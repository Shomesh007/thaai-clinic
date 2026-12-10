# Backend: Supabase → Cloudflare (Workers + D1)

**Status:** code finished and tested locally. **Not yet deployed.** It needs a Cloudflare account token and the data export described below.

## Why

On the free plan, Supabase pauses a project after 7 days with no activity, which breaks booking and the admin dashboard. Cloudflare Workers and D1 never pause, and the free tier (100k requests and 5M database reads a day) is far more than the clinic needs.

## What was built

```
Browser ──► one Cloudflare Worker "thaai-clinic"
              ├─ /api/*  → worker/src/index.ts (Hono) → D1 database "thaai-clinic"
              └─ else    → static site from dist/ (SPA fallback, _headers)
```

| Piece | File |
|---|---|
| Worker config: assets, D1 binding, public vars | `wrangler.jsonc` |
| API: public slots and booking, admin auth and dashboard | `worker/src/index.ts` |
| Password hashing (PBKDF2-SHA256, 100k iterations) | `worker/src/password.ts` |
| D1 schema | `worker/migrations/0001_init.sql` |
| Make an admin password hash | `worker/scripts/hash-password.mjs` (`npm run admin:hash -- 'pw'`) |
| Export from Supabase into D1 statements | `worker/scripts/export-from-supabase.sql` |
| Frontend API client | `src/lib/api.ts` |
| Data functions (same names as before, now `fetch('/api/…')`) | `src/lib/appointments.ts` |
| Security headers (moved from `vercel.json`) | `public/_headers` |

**Dropped:** `@supabase/supabase-js` and `src/lib/supabase.ts`. The gzipped JS went from about 214 KB to 154 KB. `supabase/migrations/` is kept for history only.

### How the security rules map

| Supabase | Cloudflare |
|---|---|
| RLS: public may read open future slots | `GET /api/slots` returns only available, unbooked slots dated today or later (IST) |
| RLS: anyone may insert an online appointment | `POST /api/appointments`, validated. Date and time are taken **from the slot**, never from the client |
| Trigger `validate_appointment_slot` | `INSERT … SELECT … WHERE slot is available` (atomic) |
| Partial unique index (one active booking per slot) | The same partial unique index in SQLite |
| `appointment_slot_locks` and its trigger | Not needed: the Worker can see bookings, the public can't |
| Supabase Auth and `admin_profiles` | `POST /api/admin/login` checks `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH`, then sets an `HttpOnly; Secure; SameSite=Strict` JWT cookie (12 hours) |
| RLS: admins only | Every `/api/admin/*` route except login checks the cookie |

`Cache-Control: no-store` and secure headers are set on every API response. Turnstile bot protection is built in but **off** until a `TURNSTILE_SECRET` is set.

### Tests run (local `wrangler dev` with a local D1)

27 API checks passed:
- auth: wrong password, cookie flags, logout
- validation
- five simultaneous bookings of one slot, where exactly one succeeds and four get 409
- booked or closed slots hidden from the public
- cancelling a booking reopens its slot
- offline bookings
- `/credits` served without a redirect
- SPA fallback

In the browser, these also worked:
- admin login, and the session surviving a reload
- adding a slot
- a patient booking through the real UI, which returned a reference code

## Deploy runbook

Run this from the repo, logged in with `npx wrangler login` or with `CLOUDFLARE_API_TOKEN` set. The token needs Workers Scripts (Edit), D1 (Edit), Workers Routes (Edit) and, for the custom domain, Zone (Read).

```bash
npm ci
# 1. Database
npx wrangler d1 create thaai-clinic          # copy database_id into wrangler.jsonc
npm run db:migrate                            # applies worker/migrations to the remote D1

# 2. Secrets (prompted, never committed)
npm run admin:hash -- 'CHOOSE-A-STRONG-PASSWORD'   # copy the printed pbkdf2$… value
npx wrangler secret put ADMIN_PASSWORD_HASH        # paste it
openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET
# Admin username is "doctor" (vars.ADMIN_USERNAME in wrangler.jsonc). Change it there if you like.

# 3. Data from Supabase (patient data: seed.sql is git-ignored)
#    Supabase dashboard → SQL Editor → run worker/scripts/export-from-supabase.sql
#    → copy the `stmt` column into worker/migrations/seed.sql
npx wrangler d1 execute thaai-clinic --remote --file=worker/migrations/seed.sql

# 4. Ship
npm run deploy                                # builds and deploys to thaai-clinic.<account>.workers.dev
```

**5. Check it on the `*.workers.dev` URL:**
- Book a test slot.
- Log in at `/admin`.
- Cancel the test booking.

**6. Move the domain:**
- In the Cloudflare dashboard, add `thaaiclinic.com` as a site if it isn't one already, and change the nameservers at the registrar.
- Go to Workers → thaai-clinic → Settings → Domains & Routes → add the custom domains `thaaiclinic.com` and `www.thaaiclinic.com`.
- Add a redirect rule: `www` → apex, 301.
- After that, remove the domain from Vercel.

**7. Clean up after a quiet week:** delete the Supabase project and the Vercel project, and `vercel.json` can go.

**For a zero-downtime switch:**
1. Build the Vercel site once with `VITE_BOOKING_DISABLED=true`. Online booking then shows "call the clinic".
2. Export the data and import it into D1.
3. Point the domain at Cloudflare.

## Local development

```bash
cp .env.example .env                       # optional
npm run admin:hash -- 'test'               # put the output in .dev.vars:
# .dev.vars
# ADMIN_PASSWORD_HASH="pbkdf2$100000$…"
# SESSION_SECRET="any-long-random-string"
npm run db:migrate:local
npm run cf:dev                             # http://localhost:8787 (site + API)
npm run dev                                # Vite only (port 3000): API calls fail unless VITE_API_BASE points at :8787
```

## Optional: turn on Turnstile

1. In the Cloudflare dashboard, go to Turnstile → add a widget for `thaaiclinic.com`.
2. Run `npx wrangler secret put TURNSTILE_SECRET`.
3. Render the widget on the confirm step of `BookAppointmentScreen` and pass its token as `turnstileToken` to `createAppointment()`. The API client already forwards it.

Once the secret is set, the server rejects bookings without a valid token, so do step 3 before step 2.
