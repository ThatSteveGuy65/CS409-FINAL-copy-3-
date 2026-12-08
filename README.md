# Illinois Spaces

Building hours and classroom schedules are available on each spot's detail page. See [schedule data, refresh setup, and limitations](docs/schedules.md). The initial import includes 109 rooms across six existing buildings, with date-specific building/library hours and a campus-time date/time picker.

Discover, rate, and review study spots around the UIUC campus. CS409 final project, team **rtfm**.

| Layer | Tech |
|---|---|
| Frontend | React 19 + TypeScript + Tailwind CSS v4 (Vite), Leaflet / OpenStreetMap map |
| API | Node.js + Express 5, RESTful JSON (`/api/...`), Zod validation |
| Database | PostgreSQL on Supabase |
| Auth | Supabase Auth (email + password, plus a public username) |

```
client/      React app (pages, components, hooks, API client)
server/      Express API (routes, auth middleware, repositories, filtering logic, tests)
supabase/    schema.sql: tables, trigger, view, row-level security
docs/        API reference, project plan / requirement checklist, heuristic evaluation
```

## Quick start

Requires Node 20.6+.

```bash
npm install
npm run dev          # API on :4000, web app on http://localhost:5173
```

With no Supabase keys, the API serves 17 active study spots from memory (plus an archived UGL record for old links and review history), so you can **browse, search, filter, and use the map right away**. Logging in and writing reviews need Supabase (below).

## Connect Supabase (one person sets this up, then shares the keys privately)

1. Create a project at [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste [supabase/schema.sql](supabase/schema.sql) and run it.
3. **Project Settings → API**: copy the URL, the `anon` key, and the `service_role` key.
4. `cp server/.env.example server/.env` and fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. `cp client/.env.example client/.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. `npm run seed` loads the study spots into the database.
7. Optional for faster local testing: **Authentication → Providers → Email**, turn off "Confirm email".

`npm run dev` again: the API log should say `supabase store`.

> Never commit `.env` files. The `service_role` key bypasses row-level security and must stay on the server.

## Scripts (from the repo root)

### Render hosting

`render.yaml` configures one free Node service for the frontend and API. Use the repository root, build with `npm ci --include=dev && npm run build`, and start with `npm start`. Set `NODE_VERSION=22`, `NODE_ENV=production`, and `SERVE_CLIENT=true`; configure `/api/health` as the health check.

Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as backend environment variables, plus `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the frontend build. Leave `VITE_API_URL` unset for this single-origin deployment. The service-role key must never use a `VITE_` prefix. Set Supabase Auth's Site URL to the deployed address and allow its `/reset-password` redirect. Free Render instances sleep when idle, so the first visit can take longer.

### Commands

| Command | What it does |
|---|---|
| `npm run dev` | API + web app with hot reload |
| `npm test` | API tests (filtering logic, validation, auth, review ownership) |
| `npm run build` | Type-check and build the frontend into `client/dist` |
| `npm run lint` | Type-check the frontend |
| `npm run seed` | Upsert seed locations into Supabase |
| `npm run seed -w server -- --dry-run` | Preview location rows without writing to Supabase |

For an existing shared database, target only the locations you intend to change. The directory expansion is:

```bash
npm run seed -w server -- --dry-run --ids=orange-room,siebel-center-design,music-performing-arts-library,ricker-library,undergrad-library
# After reviewing the preview, omit --dry-run to apply the five location rows.
```

This preserves location IDs, reviews, and profiles. Do not delete the old UGL row: reviews reference it. New source/access information is maintained in `server/src/data/locationDetails.js`, with no database migration required. See [location sources](docs/location-sources.md).

## How it works

- **Favorites.** Open a spot and press the star beside its name to save or remove it. Saved spots appear above the other locations and follow the current search, filters, and sort. Favorites persist in this browser without signing in; they do not sync between devices or accounts.
- **Appearance.** The header's sun/moon switch changes between light and dark themes, including the map. It starts with the device preference and remembers an explicit choice in this browser. Theme changes preserve filters and unfinished review inputs.
- **Auth.** The browser signs in with Supabase Auth and sends the access token as `Authorization: Bearer …`. The API verifies it (`supabase.auth.getUser`) before any write and checks that the user owns the review before an edit or delete.
- **Ratings.** Each spot starts with estimated scores (noise, outlets, Wi-Fi, seat availability). Once it has reviews, the community averages replace the estimates (the `location_stats` view).
- **Busyness.** A typical hourly curve per spot (sample data; real-time occupancy is out of scope per the proposal).
- **Filters** live in the URL (`/?noiseMax=2&outletsMin=4`), so reload, back/forward, and sharing a link all keep them.

See [docs/api.md](docs/api.md) for the endpoints and [docs/project-plan.md](docs/project-plan.md) for the requirement checklist, roles, and timeline.

For the final handoff, see [the observed evaluation results](docs/heuristic-evaluation.md), [design explanation](docs/design-explanation.md), and [demo script and submission checklist](docs/demo-and-submission.md).

## Team

| Member | Role |
|---|---|
| Zisu | Authentication and user management |
| Adrian | Backend API and database |
| Steve | Study location directory, search, and filtering |
| Darwin | Rating and review functionality |
| Honne | UI/UX design, responsiveness, and testing |
