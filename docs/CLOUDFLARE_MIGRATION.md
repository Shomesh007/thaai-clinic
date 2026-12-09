# Plan: move the backend from Supabase to Cloudflare

Status: **planned, not started.** Nothing in this plan has been implemented yet.

## Why

On the free plan, Supabase **pauses a project after 7 days without activity**. A small clinic site can easily go a week without a booking or an admin login. When the project is paused, booking and the admin dashboard break until someone restores it by hand.

On Cloudflare's free tier, Workers and D1 never pause, and the limits are far above what this clinic needs:

| | Free limit | Thaai Clinic's likely usage |
|---|---|---|
| Workers requests | 100,000 / day | a few hundred |
| D1 rows read | 5 million / day | a few thousand |
| D1 rows written | 100,000 / day | tens |
| D1 storage | 5 GB | well under 10 MB |

Check the limits again before starting. Cloudflare changes them.

## What the backend does today

There is only a little backend, which makes the move small.

- **Tables** (`supabase/migrations/`):
  - `availability_slots` (date, start, end, `is_available`)
  - `appointments` (reference code, slot, patient name and phone, date, time, reason, status, `booking_source` online or offline)
  - `appointment_slot_locks` (one row per booked slot, kept in sync by a trigger)
  - `admin_profiles` (which Supabase Auth user is the doctor)
- **Rules:**
  - Postgres RLS lets the public read open slots and insert online appointments.
  - Only the admin can read appointments and manage slots.
  - A partial unique index stops a slot being double-booked: `appointments(slot_id) where status = 'upcoming'`.
- **Auth:** Supabase email and password for a single admin. A short username is mapped to `<username>@thaaiclinic.com` (see `signInAdmin` in `src/lib/appointments.ts`).
- **Frontend access:** everything goes through `src/lib/appointments.ts` and `src/lib/supabase.ts`. The screens (`BookAppointmentScreen`, `AdminScreen`) only call functions from `appointments.ts`. `AdminScreen.tsx` also calls `requireSupabase().auth.getSession()` directly, around lines 75–80.

## Target architecture

```
Browser (React SPA)
   │  fetch('/api/...')            same origin, HttpOnly session cookie
   ▼
Cloudflare Worker (Hono router)  ── Turnstile check on public booking
   │
   ▼
Cloudflare D1 (SQLite)
```

- **API:** one Worker using **Hono** for routing, in a new `worker/` folder with its own `wrangler.toml`.
- **Database:** **D1.** The schema is ported to SQLite (see below).
- **Admin auth:**
  - Use a Worker login endpoint. Store the password as a salted **PBKDF2** hash (WebCrypto) in a Worker secret, not in the database.
  - Return a signed, `HttpOnly; Secure; SameSite=Strict` session cookie (HS256 JWT, 12-hour lifetime).
  - There is only one admin, so no user table is needed.
  - *Alternative with no code:* put `/api/admin/*` behind **Cloudflare Access** (Zero Trust free tier, email one-time PIN). This is stronger, but the doctor logs in through Cloudflare's screen instead of the app's own one.
- **Spam protection on public booking:**
  - Add **Turnstile** (free) to the booking form and verify it in the Worker.
  - Optionally use the Workers rate-limiting binding (for example, 5 bookings per IP per 10 minutes).
- **Hosting the frontend:** either option works.
  - **A. Keep Vercel for the SPA** and call the Worker on `api.thaaiclinic.com`. This needs CORS and a cookie with `Domain=thaaiclinic.com`.
  - **B. Move the SPA to Cloudflare as well** (Workers static assets or Pages), with the Worker on `/api/*` of the same domain. This is simpler: same origin, no CORS, one dashboard.
  - **Recommendation: B.** The redirects and headers in `vercel.json` move into a `_headers` / `_redirects` file or into the Worker. The SEO static pages in `public/*/index.html` work unchanged.

## SQLite schema (D1)

```sql
-- worker/migrations/0001_init.sql
CREATE TABLE availability_slots (
  id TEXT PRIMARY KEY,                       -- crypto.randomUUID()
  slot_date TEXT NOT NULL,                   -- 'YYYY-MM-DD'
  start_time TEXT NOT NULL,                  -- 'HH:MM'
  end_time TEXT NOT NULL,
  is_available INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK (end_time > start_time),
  UNIQUE (slot_date, start_time)
);

CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  reference_code TEXT NOT NULL UNIQUE,
  slot_id TEXT REFERENCES availability_slots(id) ON DELETE SET NULL,
  patient_name TEXT NOT NULL CHECK (length(trim(patient_name)) BETWEEN 2 AND 120),
  patient_phone TEXT NOT NULL CHECK (length(trim(patient_phone)) BETWEEN 7 AND 30),
  appointment_date TEXT NOT NULL,
  appointment_time TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 2 AND 500),
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming','completed','cancelled')),
  booking_source TEXT NOT NULL DEFAULT 'online' CHECK (booking_source IN ('online','offline')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Same double-booking guard as Postgres: SQLite supports partial unique indexes.
CREATE UNIQUE INDEX appointments_one_active_per_slot
  ON appointments(slot_id) WHERE slot_id IS NOT NULL AND status = 'upcoming';
CREATE INDEX appointments_date ON appointments(appointment_date, appointment_time);
CREATE INDEX slots_date ON availability_slots(slot_date, start_time);
```

What is dropped and why:

- **`appointment_slot_locks` and its trigger:** they existed only because RLS hid `appointments` from the public. The Worker can query booked slot IDs directly and return only open slots. Postgres error `23505` becomes the SQLite error `UNIQUE constraint failed`, which the Worker maps to HTTP `409`.
- **`admin_profiles`:** replaced by the single-admin secret.
- **RLS:** replaced by checks in the Worker. Public routes never return patient data.

## API (mirrors `src/lib/appointments.ts`)

| Method and path | Auth | Replaces |
|---|---|---|
| `GET /api/slots?from=&to=` | public | `getAvailableSlots` |
| `POST /api/appointments` (+ Turnstile token) | public | `createAppointment` (server makes the reference code) |
| `POST /api/admin/login` / `POST /api/admin/logout` / `GET /api/admin/me` | — / admin / admin | `signInAdmin`, `signOutAdmin`, the `getSession` check in `AdminScreen` |
| `GET /api/admin/slots` | admin | `getAdminSlots` |
| `POST /api/admin/slots` | admin | `addAdminSlot` |
| `PATCH /api/admin/slots/:id` `{is_available}` | admin | `removeAdminSlot`, `setAdminSlotAvailability` |
| `POST /api/admin/close-date` `{date}` | admin | `closeAdminDate` |
| `GET /api/admin/appointments` | admin | `getAdminAppointments` |
| `PATCH /api/admin/appointments/:id` `{status}` | admin | `updateAdminAppointmentStatus` |
| `POST /api/admin/appointments` | admin | `createAdminAppointment` (offline) |

Validate every request body in the Worker with the same length rules as the `CHECK` constraints. **Zod** is a good fit.

## Frontend changes

1. Rewrite the inside of each function in `src/lib/appointments.ts` to use `fetch('/api/…', { credentials: 'include' })`. **Keep the same names and return types**, so `BookAppointmentScreen` and `AdminScreen` hardly change.
2. In `AdminScreen.tsx` (around lines 75–80), replace `requireSupabase().auth.getSession()` and the `admin_profiles` lookup with a `GET /api/admin/me` call.
3. Replace `isSupabaseConfigured` with an `isBackendConfigured` flag, or remove it.
4. Add the Turnstile widget to the confirm step of `BookAppointmentScreen`.
5. Delete `src/lib/supabase.ts`, run `npm uninstall @supabase/supabase-js`, and remove the `VITE_SUPABASE_*` entries from `.env.example` and Vercel.

## Moving the data

1. In the Supabase SQL editor, export current data to CSV, or use `supabase db dump --data-only`:
   - `availability_slots` where `slot_date >= current_date`
   - all `appointments`
2. Convert to SQLite `INSERT` statements: UUIDs stay as text, `time` becomes `'HH:MM'`, and booleans become `0`/`1`.
3. Load into D1 with `wrangler d1 execute thaai --remote --file=seed.sql`.
4. Freeze bookings briefly: add a "call the clinic to book" banner, switch DNS or deploy, then remove the banner.

## Steps (roughly 1–2 working days)

1. `npm create cloudflare@latest worker -- --type=hello-world`, add Hono, then `wrangler d1 create thaai`.
2. Write `0001_init.sql` and apply it locally (`wrangler d1 migrations apply thaai --local`).
3. Build the routes. Test them locally with `wrangler dev` and the Vite proxy (`server.proxy['/api']`).
4. Admin auth: generate the PBKDF2 hash with a small script, then run `wrangler secret put ADMIN_PASSWORD_HASH` and `wrangler secret put SESSION_SECRET`.
5. Add Turnstile: create the site key and secret, and add the widget and server check.
6. Rewrite `appointments.ts` and the session check in `AdminScreen`.
7. Move the data (above). Deploy. Point the domain (option B) or `api.` (option A).
8. Watch it for a week, then delete the Supabase project.

## Stopgap until then

To stop Supabase pausing in the meantime, ping it at least every few days. A scheduled GitHub Action works:

```yaml
# .github/workflows/keep-supabase-awake.yml
on: { schedule: [{ cron: '17 3 */3 * *' }], workflow_dispatch: {} }
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: >
          curl -fsS "$URL/rest/v1/availability_slots?select=id&limit=1"
          -H "apikey: $KEY" -H "Authorization: Bearer $KEY"
        env: { URL: '${{ secrets.SUPABASE_URL }}', KEY: '${{ secrets.SUPABASE_ANON_KEY }}' }
```

Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` as repository secrets. The anon key is already public in the frontend, so it is safe to use here.
