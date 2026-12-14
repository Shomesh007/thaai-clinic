# Thaai Clinic — handoff notes

Last updated: 2026-12-14. Read this first if you are picking the project up in a new session or handing it to another developer.

## What this is

Thaai Clinic (Dr. Sakthimaindan Karthigeyan, general physician, Karaikal) is a mobile-first web app. It is live at **https://thaaiclinic.com** and the canonical domain has no `www`. Built by **GSV (https://www.builtbygsv.in)**.

**Stack:**
- React 19, Vite 6, Tailwind CSS v4 (tokens live in `@theme` in `src/index.css`), `motion` (`motion/react`), lucide-react (used sparingly)
- Backend: **Cloudflare Worker + D1** (`worker/`, `wrangler.jsonc`). The code is done and tested locally, but **not deployed yet**; see `docs/CLOUDFLARE_MIGRATION.md`. Production still runs the old Supabase build on Vercel until then.
- Hosting: Vercel today; the same Cloudflare Worker will serve the site after the switch

**Commands:** `npm i`, then:
- `npm run dev`: Vite only, port 3000
- `npm run cf:dev`: site and API on :8787, needs `.dev.vars`
- `npm run build`
- `npm run lint`: typechecks the app and the worker
- `npm run deploy`

## How the app is put together

- **Routing:**
  - Routes are state-based tabs (`TabType` in `src/types.ts`), mapped to URLs in `src/App.tsx` (`PATH_TO_TAB`, `TAB_TO_PATH`, `TAB_META`) with pushState.
  - To add a route: add it to `TabType`, add it to those three maps, render it in `App.tsx`, add a static page `public/<route>/index.html`, add the route to `SEO_ROUTE_PAGES` in `vite.config.ts`, and add it to `public/sitemap.xml`.
- **SEO:**
  - Every route has a crawlable static HTML page in `public/<route>/index.html`, which a Vite plugin hydrates at build time.
  - JSON-LD lives in `index.html` and in each screen.
  - `llms.txt` exists in two places: the repo root and `public/`. Keep both in sync.
- **Data:**
  - Appointments, record notes, tips and notifications are kept in localStorage (`thaai_*` keys), read through `src/lib/storage.ts` (`loadList`), which survives corrupted or blocked storage and strips old demo entries (`DEMO_IDS` in `src/mockData.ts`).
  - Patients start with **no** appointments or records. Health tips are real content; the two notifications are general clinic notices.
  - "Health Records" is a list of notes kept on the phone only. It uploads nothing, and the screen says so.
  - Patient name and phone checks live in `shared/patient.ts`, used by both the booking form and the Worker.
  - Appointments and the admin dashboard go through `src/lib/appointments.ts`, then `src/lib/api.ts`, to the Worker at `/api/*`, which uses D1.
  - Clinic hours are defined once in `src/lib/clinicHours.ts` (morning 8–1, evening 5–11, IST).

## Design system (keep to it)

- **Colours** (Tailwind tokens):

  | Token | Hex | Use |
  |---|---|---|
  | `rose` | `#D81B60` | primary |
  | `plum` | `#3B0A24` | text, dark surfaces |
  | `blush` | `#FBF1F4` | page background |
  | `turmeric` | `#E3A018` | accent |
  | `leaf` | `#2E7D5B` | open, WhatsApp |

- **Type:**
  - Body: **Plus Jakarta Sans Variable** (`font-sans`).
  - Headings: **Bricolage Grotesque Variable** (`font-display`).
  - Both are self-hosted through Fontsource and imported in `src/main.tsx`. Do not add Google Fonts.
- **Motif:** the **kolam** (Karaikal doorstep dot-and-line drawing), drawn as SVG in `src/components/ui/Kolam.tsx`:
  - `Kolam` is the lattice, which can draw itself in with `draw`.
  - `KolamMark` is the small glyph used in section titles.
  - `Seal` is the certificate seal.
  - Use it **instead of** icons and illustrations. Exception: the homepage Quick Access grid uses the six original icon PNGs (owner's request, 2026-12-14).
- **Shared UI:**
  - `ui/Motion.tsx`: `EASE_OUT`, `fadeUp`, `stagger`, `Reveal`, `CountUp`, `SectionTitle`
  - `ui/OpenStatus.tsx`: `OpenStatusPill` (light and dark tones) and `DayStrip` (today's timeline with a "now" marker)
  - `ui/BuiltByBadge.tsx`: the GSV credit footer that links to `/credits`
- **Anti-"AI slop" rules the owner asked for:**
  - No lucide icon grids or clip-art PNG icons (except the homepage Quick Access grid, see above).
  - No ALL-CAPS eyebrow labels. Use sentence case.
  - No gradient icon squares.
  - Do not fade up every section. Give each page one orchestrated motion moment.
  - Prefer typographic layouts: numbered rows, display numerals, bento tiles with text.
  - `<MotionConfig reducedMotion="user">` wraps the app. Keep motion accessible.
- **The owner's hard rule:** do **not** change the About Doctor hero (gradient, ECG trace, ring photo, stats, bio). Everything below the bio is `AboutDoctorDetails.tsx`, and that part can change.

## What has been done

- **Merged PR [Shomesh007/thaai-clinic#1](https://github.com/Shomesh007/thaai-clinic/pull/1)**:
  - Redesigned About Doctor (below the hero), Services, Clinic Info, Consult Now and Profile.
  - Added the bottom-nav indicator, page transitions, motion-based modals and premium typography.
  - Added the **/credits** page for GSV: a "prescription pad" with a signature that draws in, a stamp, a credits roll and a call to action for a web developer in Karaikal. It has AboutPage JSON-LD, and `index.html` declares GSV as the WebSite `creator`.
- **This branch** (`claude/affectionate-wright-80we95`, after PR 1):
  - **Home** keeps the Vanakkam header and the `home-bg` art. The greeting now uses display type, and the waving emoji is gone. Below the header:
    - A doctor card with the live status pill. When an appointment is booked, a calendar-leaf "next visit" card appears instead.
    - Typographic bento tiles replace the six clip-art PNG icons.
    - A "Today at the clinic" `DayStrip`.
    - A plum help band with Call and WhatsApp.
  - **Health Tips:**
    - The most-liked tip is the featured plum plate with a kolam.
    - Categories are a text filter with a sliding underline and counts.
    - Tips are numbered editorial rows with a category dot and a hand-drawn heart for "helpful".
    - The reading sheet has a pull-quote and display numerals.
    - Category icons and the Sparkles graphic are gone.
  - `src/utils/preloadImages.ts`: stopped preloading the unused icon PNGs.
  - `docs/CLOUDFLARE_MIGRATION.md`: the backend migration plan.

## Deploy to Cloudflare (step by step)

**Status (2026-12-11): steps 1–7 are done. thaaiclinic.com is live on the Cloudflare Worker.**
- The Worker is live at https://thaai-clinic.beatchain.workers.dev (Cloudflare account gurugsv777, D1 `thaai-clinic`, id `b739d327-0141-413a-98aa-9e4d2be403ec`, APAC).
- The remote migration has run. `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` are set as Worker secrets. The admin username is now `thaiclinic` (`vars.ADMIN_USERNAME`).
- **Step 4 was skipped:** the old Supabase project (`gciqklbfmcxxbxoyntox`) no longer exists, and the owner chose to start fresh. D1 starts empty, so the doctor adds available times in `/admin`.
- Checked on workers.dev: health, wrong password gives 401, login, add a slot, public booking, a second booking of the same slot gives 409, admin sees the booking, cancel, and `/`, `/credits`, `/about-doctor`, `/book-appointment` and `/admin` return 200. The test rows were deleted afterwards.
- **Domain (step 7, 2026-12-11):**
  - The nameservers are Cloudflare's (`donna`/`kolton.ns.cloudflare.com`). The registrar is still Hostinger.
  - The old Vercel A/CNAME records were deleted. The TXT google-site-verification record was kept.
  - The Worker custom domains are `thaaiclinic.com` and `www.thaaiclinic.com`.
  - The redirect rule "www to apex (301)" (`http_request_dynamic_redirect`) sends `www` to `https://thaaiclinic.com` + path, keeping the query string.
  - Checked on the real domain: `/api/health` is ok, `www` gives a 301, login, add a slot, book, a second booking gives 409, cancel. The test rows were deleted.
- **Next:**
  - Step 8: merge to `main`.
  - After a quiet week: remove the domain from Vercel, then delete the Vercel project and `vercel.json`.
  - Rotate the admin password, because it was shared in chat.
  - Done: the booking confirmation no longer claims an SMS was sent; it asks the patient to keep the reference ID and gives the clinic number.

The original steps follow for reference. Full detail is in `docs/CLOUDFLARE_MIGRATION.md`.

1. **Get the code and log in**
   ```bash
   git checkout claude/affectionate-wright-80we95 && git pull
   npm ci
   npx wrangler login            # opens the browser; pick your Cloudflare account
   ```
2. **Create the database**
   ```bash
   npx wrangler d1 create thaai-clinic
   ```
   Copy the printed `database_id` into `wrangler.jsonc`, replacing the `00000000-…` placeholder. Commit that change.
   ```bash
   npm run db:migrate            # creates the tables in the remote D1
   ```
3. **Set the admin password and session secret.** These are never committed.
   ```bash
   npm run admin:hash -- 'CHOOSE-A-STRONG-PASSWORD'   # prints pbkdf2$100000$...
   npx wrangler secret put ADMIN_PASSWORD_HASH        # paste the printed value
   openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET
   ```
   The admin username is `thaiclinic`. To change it, edit `vars.ADMIN_USERNAME` in `wrangler.jsonc`.
4. **Copy the existing bookings from Supabase**
   1. Open the Supabase dashboard for the clinic project (ref `gciqklbfmcxxbxoyntox`) → SQL Editor.
   2. Paste and run `worker/scripts/export-from-supabase.sql`.
   3. Copy every row of the `stmt` column into a new file, `worker/migrations/seed.sql`. It contains patient data, is git-ignored, and must never be committed.
   4. Load it:
      ```bash
      npx wrangler d1 execute thaai-clinic --remote --file=worker/migrations/seed.sql
      ```
5. **Deploy**
   ```bash
   npm run deploy                # builds the site and deploys the Worker
   ```
   It prints a `https://thaai-clinic.<your-subdomain>.workers.dev` URL.
6. **Check it on that URL**
   - Open `/book-appointment` and book a test slot.
   - Log in at `/admin` (`doctor` + your password). You should see the test booking; cancel it.
   - Open `/credits` and `/about-doctor` and make sure they load.
7. **Move the domain**
   1. In the Cloudflare dashboard, add the site `thaaiclinic.com` if it isn't there, and switch the nameservers at your registrar to Cloudflare's.
   2. Go to Workers & Pages → `thaai-clinic` → Settings → Domains & Routes → add `thaaiclinic.com` and `www.thaaiclinic.com`.
   3. Add a redirect rule from `www.thaaiclinic.com/*` to `https://thaaiclinic.com/$1` (301).
   4. For zero downtime: just before the switch, redeploy the old Vercel site with the env var `VITE_BOOKING_DISABLED=true`, so online booking shows "call the clinic", and redo step 4 so you don't miss late bookings.
8. **Merge and clean up**
   - Merge the branch to `main` only after the domain points to Cloudflare.
   - After a quiet week, remove the domain from Vercel, then delete the Vercel and Supabase projects and `vercel.json`.
9. **Optional: bot protection**
   1. Go to Turnstile in the dashboard and add a widget for `thaaiclinic.com`.
   2. Add the widget to the booking confirm step. It passes `turnstileToken` to `createAppointment()`.
   3. Then run `npx wrangler secret put TURNSTILE_SECRET`.

**Troubleshooting**
- `npx wrangler tail` streams live Worker logs.
- An admin `401` means a wrong password or an expired session; log in again.
- A booking `409` means the slot was just taken.

## Next up (in priority order)

1. **Deploy the Cloudflare backend.** The code is written and passes 27 local API checks plus a browser booking test. Follow "Deploy to Cloudflare (step by step)" above:
   - create the D1 database and set the secrets
   - export the data from Supabase with `worker/scripts/export-from-supabase.sql` and import it
   - run `npm run deploy`
   - move the domain

   Don't merge this branch to main while Vercel is still production: the new frontend calls `/api`, and Vercel doesn't have it.
2. **Bundle size.** It is now 154 KB gzipped after Supabase was removed. Lazy-load the admin, booking and credits screens with `React.lazy`.
3. **Remaining screens that still use the old look:**
   - `AppointmentsScreen`, `BookAppointmentScreen`, `HealthRecordsScreen`, `NotificationsDrawer`, `WelcomeScreen`, `AdminScreen`
   - The ALL-CAPS labels on `CreditsScreen`
   - Apply the design rules above to all of these.
4. **Search Console:**
   - Submit `https://thaaiclinic.com/sitemap.xml`.
   - Make sure `www.thaaiclinic.com` redirects (301) to the domain without `www`, in Vercel → Domains.
5. **Turnstile** (bot check on booking): the Worker supports it; the widget isn't added yet. See step 9 above. The owner chose to leave it for now (2026-12-14).

## Changes on 2026-12-14 (after an audit)

- Booking form: name and mobile start empty and are validated (10-digit Indian mobile; the clinic's own number is refused), in the browser and in the Worker.
- Homepage: the six-icon Quick Access grid is back.
- Clinic Info: the map is searched by address so it pins the clinic.
- Rate limits (`ratelimits` in `wrangler.jsonc`): admin sign-in and online booking, 5 a minute per IP each. Over the limit the API returns 429.
- Online booking hides and refuses slots that have already started (IST). The doctor's offline bookings still may use them, for walk-ins.
- Patients can cancel (`POST /api/appointments/cancel`, reference + phone) and reschedule (the old booking is cancelled once the new one is confirmed).
- Closing a day in `/admin` lists the patients already booked that day so the doctor can call them.
- Demo data removed; the "Health Records" upload and the fake QR pass replaced with honest versions.
- An error boundary shows the clinic's number instead of a blank page.
- Removed unused packages (`express`, `@google/genai`, `dotenv`, `tsx`, `autoprefixer`); Vite updated; `npm audit` is clean.
- Content-Security-Policy added in `public/_headers`. **Adding any outside script, font, image or frame needs a matching CSP change there.**
- Removed leftovers: `supabase/`, `.codex-remote-attachments/`, `metadata.json`, unused images.

## Things that will bite you

- **Unit testing:** there are no tests. Checks are `npm run lint` and `npm run build`, plus screenshots taken with Playwright at a 390×844 viewport.
- **Splash screen:** it shows unless `localStorage.thaai_visited` is set. Set it before taking screenshots.
- **Animating percentages:** motion's percentage keyframes resolve wrongly for the credits roll, which is why it uses the CSS animation `animate-credits-roll`.
- **The admin login:** after the switch, the username is `vars.ADMIN_USERNAME` in `wrangler.jsonc` (now `thaiclinic`; a `@thaaiclinic.com` suffix is accepted). The password is stored only as a PBKDF2 hash in the Worker secret `ADMIN_PASSWORD_HASH`. Change it by running `npm run admin:hash` and then `wrangler secret put` again.
- **`seed.sql` contains patient data.** It is git-ignored; never commit it.
- **`.dev.vars`** holds local secrets and is git-ignored.
