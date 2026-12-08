# Illinois Spaces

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

With no Supabase keys, the API serves the 14 seed spots from memory, so you can **browse, search, filter, and use the map right away**. Logging in and writing reviews need Supabase (below).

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

| Command | What it does |
|---|---|
| `npm run dev` | API + web app with hot reload |
| `npm test` | API tests (filtering logic, validation, auth, review ownership) |
| `npm run build` | Type-check and build the frontend into `client/dist` |
| `npm run lint` | Type-check the frontend |
| `npm run seed` | Upsert seed locations into Supabase |

## How it works

- **Auth.** The browser signs in with Supabase Auth and sends the access token as `Authorization: Bearer …`. The API verifies it (`supabase.auth.getUser`) before any write and checks that the user owns the review before an edit or delete.
- **Ratings.** Each spot starts with estimated scores (noise, outlets, Wi-Fi, seat availability). Once it has reviews, the community averages replace the estimates (the `location_stats` view).
- **Busyness.** A typical hourly curve per spot (sample data; real-time occupancy is out of scope per the proposal).
- **Filters** live in the URL (`/?noiseMax=2&outletsMin=4`), so reload, back/forward, and sharing a link all keep them.

See [docs/api.md](docs/api.md) for the endpoints and [docs/project-plan.md](docs/project-plan.md) for the requirement checklist, roles, and timeline.

## Team

| Member | Role |
|---|---|
| Zisu | Authentication and user management |
| Adrian | Backend API and database |
| Steve | Study location directory, search, and filtering |
| Darwin | Rating and review functionality |
| Honne | UI/UX design, responsiveness, and testing |
