import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { sign, verify } from 'hono/jwt';
import { secureHeaders } from 'hono/secure-headers';
import { verifyPassword } from './password';
import { normalizeIndianMobile, patientNameError, patientPhoneError } from '../../shared/patient';

/**
 * Thaai Clinic backend on Cloudflare Workers + D1.
 * Replaces Supabase (tables, RLS and Auth). Static files in dist/ are served by
 * the Workers assets binding; only /api/* reaches this code.
 */
export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** Login name for the doctor's dashboard, e.g. "doctor". */
  ADMIN_USERNAME: string;
  /** pbkdf2$<iterations>$<saltB64>$<hashB64> — make with `npm run admin:hash`. */
  ADMIN_PASSWORD_HASH: string;
  /** Random string (32+ chars) used to sign the session cookie. */
  SESSION_SECRET: string;
  ADMIN_DISPLAY_NAME?: string;
  /** Optional. When set, online bookings must carry a valid Turnstile token. */
  TURNSTILE_SECRET?: string;
  /** Rate limiters from wrangler.jsonc ("ratelimits"). */
  LOGIN_LIMITER: RateLimit;
  BOOKING_LIMITER: RateLimit;
}

type AppContext = Context<{ Bindings: Env }>;

const SESSION_COOKIE = 'thaai_admin';
const SESSION_HOURS = 12;
const STATUSES = ['upcoming', 'completed', 'cancelled'] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

class HttpError extends Error {
  constructor(public status: 400 | 401 | 404 | 409 | 429, message: string) {
    super(message);
  }
}

// ---------- helpers ----------

/** The current date (YYYY-MM-DD) and time (HH:MM) in the clinic's timezone (IST). */
function istNow(): { date: string; time: string } {
  const iso = new Date(Date.now() + 330 * 60_000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

/** Today's date in the clinic's timezone (IST), YYYY-MM-DD. */
function istToday(): string {
  return istNow().date;
}

function str(v: unknown, field: string, min: number, max: number): string {
  if (typeof v !== 'string') throw new HttpError(400, `${field} is required.`);
  const t = v.trim();
  if (t.length < min || t.length > max) throw new HttpError(400, `${field} must be ${min}–${max} characters.`);
  return t;
}

function match(v: unknown, re: RegExp, field: string): string {
  if (typeof v !== 'string' || !re.test(v)) throw new HttpError(400, `${field} is invalid.`);
  return v;
}

/** Accepts "HH:MM" or "HH:MM:SS" and normalises to "HH:MM". */
function hhmm(v: unknown, field: string): string {
  return match(typeof v === 'string' ? v.slice(0, 5) : v, TIME_RE, field);
}

async function body(c: AppContext): Promise<Record<string, unknown>> {
  try {
    const b = await c.req.json();
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, 'Request body must be JSON.');
  }
}

function referenceCode(prefix: string): string {
  return `${prefix}-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

/**
 * Throws 429 once this IP has used up its allowance on the given limiter.
 * Counts are per Cloudflare location and reset every minute.
 */
async function rateLimit(c: AppContext, limiter: RateLimit, scope: string, message: string): Promise<void> {
  const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
  const { success } = await limiter.limit({ key: `${scope}:${ip}` });
  if (!success) throw new HttpError(429, message);
}

async function verifyTurnstile(env: Env, token: unknown, ip: string | undefined): Promise<void> {
  if (!env.TURNSTILE_SECRET) return;
  if (typeof token !== 'string' || !token) throw new HttpError(400, 'Please complete the verification check.');
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const out = (await res.json()) as { success?: boolean };
  if (!out.success) throw new HttpError(400, 'Verification failed. Please try again.');
}

const SLOT_COLS = 'id, slot_date, start_time, end_time, is_available';
const APPT_COLS =
  'id, reference_code, slot_id, patient_name, patient_phone, appointment_date, appointment_time, reason, status, booking_source, created_at';

type SlotRow = { id: string; slot_date: string; start_time: string; end_time: string; is_available: number };
const toSlot = (r: SlotRow) => ({ ...r, is_available: r.is_available === 1 });

/**
 * Books a slot atomically: the INSERT only happens if the slot exists and is
 * open, and the partial unique index rejects a second active booking.
 * Online bookings also need a slot that hasn't started yet (IST). Offline
 * bookings from the doctor may use one that has, e.g. to record a walk-in.
 */
async function bookSlot(
  env: Env,
  input: { slotId: string; name: string; phone: string; reason: string; source: 'online' | 'offline' },
) {
  const id = crypto.randomUUID();
  const code = referenceCode(input.source === 'online' ? 'THAAI' : 'THAAI-OFFLINE');
  const now = istNow();
  try {
    const res = await env.DB.prepare(
      `INSERT INTO appointments (id, reference_code, slot_id, patient_name, patient_phone, appointment_date, appointment_time, reason, status, booking_source)
       SELECT ?1, ?2, s.id, ?3, ?4, s.slot_date, s.start_time, ?5, 'upcoming', ?6
       FROM availability_slots s WHERE s.id = ?7 AND s.is_available = 1
         AND (?6 = 'offline' OR s.slot_date > ?8 OR (s.slot_date = ?8 AND s.start_time > ?9))`,
    )
      .bind(id, code, input.name, input.phone, input.reason, input.source, input.slotId, now.date, now.time)
      .run();
    if (!res.meta.changes) throw new HttpError(409, 'That time is no longer available. Please choose another.');
  } catch (err) {
    if (isUniqueViolation(err)) throw new HttpError(409, 'That time was just booked by someone else. Please choose another available time.');
    throw err;
  }
  return env.DB.prepare(`SELECT ${APPT_COLS} FROM appointments WHERE id = ?`).bind(id).first();
}

// ---------- app ----------

const app = new Hono<{ Bindings: Env }>().basePath('/api');

// API responses are personal data: never cache them.
app.use('*', secureHeaders(), async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
});

app.onError((err, c) => {
  if (err instanceof HttpError) {
    if (err.status === 429) c.header('Retry-After', '60');
    return c.json({ error: err.message }, err.status);
  }
  console.error(err);
  return c.json({ error: 'Something went wrong. Please try again.' }, 500);
});

app.get('/health', (c) => c.json({ ok: true }));

// Public: open, unbooked slots in a date range that haven't started yet (IST).
app.get('/slots', async (c) => {
  const from = match(c.req.query('from'), DATE_RE, 'from');
  const to = match(c.req.query('to'), DATE_RE, 'to');
  const now = istNow();
  const start = from < now.date ? now.date : from;
  const { results } = await c.env.DB.prepare(
    `SELECT ${SLOT_COLS} FROM availability_slots s
     WHERE s.is_available = 1 AND s.slot_date BETWEEN ?1 AND ?2
       AND (s.slot_date > ?3 OR s.start_time > ?4)
       AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = s.id AND a.status = 'upcoming')
     ORDER BY s.slot_date, s.start_time`,
  )
    .bind(start, to, now.date, now.time)
    .all<SlotRow>();
  return c.json(results.map(toSlot));
});

// Public: online booking. Date and time always come from the slot itself.
app.post('/appointments', async (c) => {
  await rateLimit(c, c.env.BOOKING_LIMITER, 'booking', 'Too many bookings from this connection. Please wait a minute and try again, or call the clinic.');
  const b = await body(c);
  await verifyTurnstile(c.env, b.turnstileToken, c.req.header('CF-Connecting-IP'));
  // Same checks as the booking form, so the doctor can always reach the patient.
  const name = str(b.patientName, 'Name', 2, 120);
  const nameError = patientNameError(name);
  if (nameError) throw new HttpError(400, nameError);
  const rawPhone = str(b.patientPhone, 'Phone number', 7, 30);
  const phoneError = patientPhoneError(rawPhone);
  if (phoneError) throw new HttpError(400, phoneError);
  const appt = await bookSlot(c.env, {
    slotId: str(b.slotId, 'Slot', 1, 64),
    name,
    phone: normalizeIndianMobile(rawPhone)!,
    reason: str(b.reason, 'Reason', 2, 500),
    source: 'online',
  });
  // Only echo back what the patient sent; never other patients' data.
  return c.json(appt, 201);
});

// Public: a patient cancels their own booking. The reference code and the
// phone number saved with the booking must both match, and only upcoming
// bookings can be cancelled, which frees the slot for someone else.
app.post('/appointments/cancel', async (c) => {
  await rateLimit(c, c.env.BOOKING_LIMITER, 'booking', 'Too many requests from this connection. Please wait a minute and try again, or call the clinic.');
  const b = await body(c);
  const reference = str(b.reference, 'Reference', 4, 64);
  const phone = str(b.phone, 'Phone number', 7, 30);
  const res = await c.env.DB.prepare(
    `UPDATE appointments SET status = 'cancelled'
     WHERE reference_code = ? AND patient_phone = ? AND status = 'upcoming'`,
  )
    .bind(reference, phone)
    .run();
  if (!res.meta.changes) {
    throw new HttpError(404, 'This booking is no longer active at the clinic. Please call the clinic if you need help.');
  }
  return c.json({ ok: true });
});

// ---------- admin auth ----------

app.post('/admin/login', async (c) => {
  await rateLimit(c, c.env.LOGIN_LIMITER, 'login', 'Too many sign-in attempts. Please wait a minute and try again.');
  const b = await body(c);
  const username = str(b.username, 'Username', 1, 200).toLowerCase().replace(/@thaaiclinic\.com$/, '');
  const password = typeof b.password === 'string' ? b.password : '';
  const okUser = username === (c.env.ADMIN_USERNAME ?? '').toLowerCase();
  const okPass = await verifyPassword(password, c.env.ADMIN_PASSWORD_HASH ?? '');
  if (!okUser || !okPass) throw new HttpError(401, 'Incorrect username or password.');

  const exp = Math.floor(Date.now() / 1000) + SESSION_HOURS * 3600;
  const token = await sign({ sub: 'admin', exp }, c.env.SESSION_SECRET, 'HS256');
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Strict',
    path: '/api',
    maxAge: SESSION_HOURS * 3600,
  });
  return c.json({ displayName: c.env.ADMIN_DISPLAY_NAME || 'Doctor' });
});

app.post('/admin/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/api' });
  return c.json({ ok: true });
});

// Everything below requires a valid session.
app.use('/admin/*', async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw new HttpError(401, 'Please sign in again.');
  try {
    await verify(token, c.env.SESSION_SECRET, 'HS256');
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.');
  }
  await next();
});

app.get('/admin/me', (c) => c.json({ displayName: c.env.ADMIN_DISPLAY_NAME || 'Doctor' }));

app.get('/admin/slots', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT ${SLOT_COLS} FROM availability_slots WHERE slot_date >= ? ORDER BY slot_date, start_time`,
  )
    .bind(istToday())
    .all<SlotRow>();
  return c.json(results.map(toSlot));
});

app.post('/admin/slots', async (c) => {
  const b = await body(c);
  const date = match(b.date, DATE_RE, 'Date');
  const start = hhmm(b.startTime, 'Start time');
  const end = hhmm(b.endTime, 'End time');
  if (end <= start) throw new HttpError(400, 'End time must be after the start time.');
  try {
    await c.env.DB.prepare(
      'INSERT INTO availability_slots (id, slot_date, start_time, end_time, is_available) VALUES (?, ?, ?, ?, 1)',
    )
      .bind(crypto.randomUUID(), date, start, end)
      .run();
  } catch (err) {
    if (isUniqueViolation(err)) throw new HttpError(409, 'That start time already exists for this date.');
    throw err;
  }
  return c.json({ ok: true }, 201);
});

app.patch('/admin/slots/:id', async (c) => {
  const b = await body(c);
  if (typeof b.is_available !== 'boolean') throw new HttpError(400, 'is_available must be true or false.');
  const res = await c.env.DB.prepare('UPDATE availability_slots SET is_available = ? WHERE id = ?')
    .bind(b.is_available ? 1 : 0, c.req.param('id'))
    .run();
  if (!res.meta.changes) throw new HttpError(404, 'Slot not found.');
  return c.json({ ok: true });
});

app.post('/admin/close-date', async (c) => {
  const b = await body(c);
  const date = match(b.date, DATE_RE, 'Date');
  await c.env.DB.prepare('UPDATE availability_slots SET is_available = 0 WHERE slot_date = ?').bind(date).run();
  // Closing a day doesn't cancel bookings already made: return them so the
  // doctor can call those patients.
  const { results } = await c.env.DB.prepare(
    `SELECT ${APPT_COLS} FROM appointments WHERE appointment_date = ? AND status = 'upcoming' ORDER BY appointment_time`,
  )
    .bind(date)
    .all();
  return c.json({ ok: true, affected: results });
});

app.get('/admin/appointments', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT ${APPT_COLS} FROM appointments ORDER BY appointment_date, appointment_time`,
  ).all();
  return c.json(results);
});

app.patch('/admin/appointments/:id', async (c) => {
  const b = await body(c);
  const status = b.status as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Unknown status.');
  try {
    const res = await c.env.DB.prepare('UPDATE appointments SET status = ? WHERE id = ?')
      .bind(status, c.req.param('id'))
      .run();
    if (!res.meta.changes) throw new HttpError(404, 'Appointment not found.');
  } catch (err) {
    if (isUniqueViolation(err)) throw new HttpError(409, 'Another active booking already holds this slot.');
    throw err;
  }
  return c.json({ ok: true });
});

app.post('/admin/appointments', async (c) => {
  const b = await body(c);
  const appt = await bookSlot(c.env, {
    slotId: str(b.slotId, 'Slot', 1, 64),
    name: str(b.patientName, 'Name', 2, 120),
    phone: str(b.patientPhone, 'Phone number', 7, 30),
    reason: str(b.reason, 'Reason', 2, 500),
    source: 'offline',
  });
  return c.json(appt, 201);
});

app.all('*', (c) => c.json({ error: 'Not found' }, 404));

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return app.fetch(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
