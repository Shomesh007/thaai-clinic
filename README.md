# Thaai Clinic

The website and appointment booking for Thaai Clinic, Karaikal (Dr. Sakthimaindan Karthigeyan, general physician): https://thaaiclinic.com

- **Frontend:** React 19, Vite 6, Tailwind CSS v4 (`src/`)
- **Backend:** one Cloudflare Worker with a D1 database (`worker/`, `wrangler.jsonc`). It serves the built site and the `/api` routes for booking and the doctor's dashboard at `/admin`.

## Run it

```bash
npm ci
npm run dev        # site only, http://localhost:3000
npm run cf:dev     # site + API, http://localhost:8787 (needs .dev.vars, see below)
npm run lint       # typechecks the app and the Worker
npm run build
npm run deploy     # builds and deploys to Cloudflare (needs `npx wrangler login`)
```

For `cf:dev`, create a git-ignored `.dev.vars` file with `SESSION_SECRET` (any long random string) and `ADMIN_PASSWORD_HASH` (from `npm run admin:hash -- 'a-password'`), then run `npm run db:migrate:local`.

## More

`HANDOFF.md` has the full notes: how the app is put together, the design rules, deployment, and what to watch out for.

Built by [GSV](https://www.builtbygsv.in).
