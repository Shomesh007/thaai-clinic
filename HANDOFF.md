# Thaai Clinic — handoff notes

Last updated: 2026-12-10. Read this first if you are picking the project up in a new session or handing it to another developer.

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
  - Tips, records and notifications are local seed data kept in localStorage (`thaai_*` keys, see `App.tsx`).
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
  - Use it **instead of** icons and illustrations.
- **Shared UI:**
  - `ui/Motion.tsx`: `EASE_OUT`, `fadeUp`, `stagger`, `Reveal`, `CountUp`, `SectionTitle`
  - `ui/OpenStatus.tsx`: `OpenStatusPill` (light and dark tones) and `DayStrip` (today's timeline with a "now" marker)
  - `ui/BuiltByBadge.tsx`: the GSV credit footer that links to `/credits`
- **Anti-"AI slop" rules the owner asked for:**
  - No lucide icon grids or clip-art PNG icons.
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

## Next up (in priority order)

1. **Deploy the Cloudflare backend.** The code is written and passes 27 local API checks plus a browser booking test. Follow the "Deploy runbook" in `docs/CLOUDFLARE_MIGRATION.md`:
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
5. **Unused assets:** the old icon PNGs in `src/assets/` (`book_appointment.png`, `consult_now.png` and others) are no longer referenced. Delete them after checking with `grep -r`.

## Things that will bite you

- **Unit testing:** there are no tests. Checks are `npm run lint` and `npm run build`, plus screenshots taken with Playwright at a 390×844 viewport.
- **Splash screen:** it shows unless `localStorage.thaai_visited` is set. Set it before taking screenshots.
- **Animating percentages:** motion's percentage keyframes resolve wrongly for the credits roll, which is why it uses the CSS animation `animate-credits-roll`.
- **The admin login:** after the switch, the username is `vars.ADMIN_USERNAME` in `wrangler.jsonc` (default `doctor`; a `@thaaiclinic.com` suffix is accepted). The password is stored only as a PBKDF2 hash in the Worker secret `ADMIN_PASSWORD_HASH`. Change it by running `npm run admin:hash` and then `wrangler secret put` again.
- **`seed.sql` contains patient data.** It is git-ignored; never commit it.
- **`.dev.vars`** holds local secrets and is git-ignored.
