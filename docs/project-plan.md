# Project plan: Illinois Spaces

## Course requirements checklist

| Requirement | How we meet it | Where |
|---|---|---|
| Team of 3–5, each with a role | 5 members, one role each (below) | README |
| Web app with a frontend | React + TypeScript + Tailwind | `client/` |
| An API | RESTful Express API: resources `locations`, `reviews`, `me` with GET/POST/PUT/DELETE, status codes, validation | `server/src/routes/`, [api.md](api.md) |
| JavaScript backend | Node.js + Express (plain ES modules) | `server/` |
| At least one database | PostgreSQL on Supabase: `profiles`, `locations`, `reviews`, the `location_stats` view | `supabase/schema.sql` |
| User authentication | Supabase Auth sign-up and login; API verifies bearer tokens and enforces review ownership; RLS blocks direct writes | `client/src/context/AuthContext.tsx`, `server/src/middleware/auth.js` |
| Heuristic evaluation with ≥ 1 revision | Evaluate with Nielsen's 10 heuristics, fix the findings, re-evaluate | [heuristic-evaluation.md](heuristic-evaluation.md) |
| Strong focus on UX, UI, and responsiveness | Mobile-first list/map toggle, URL-backed filters, plain-language scales, accessible forms, loading/empty/error states | see "UX decisions" below |

## Proposal features → implementation

| # | Proposal feature | Status | Notes |
|---|---|---|---|
| 1 | User authentication | ✅ scaffolded | Email + password + username (Supabase needs an email; the username is shown on reviews) |
| 2 | Browse on a map | ✅ | Leaflet + OpenStreetMap (free, no API key); pins by category; hovering a list item highlights its pin |
| 3 | Search and filtering | ✅ | Text, type, noise, outlets, Wi-Fi, rating, seating, scenery, "not packed now", walking distance, 6 sort orders |
| 4 | Ratings and reviews | ✅ | Overall stars + noise / outlets / Wi-Fi / seating scores + text |
| 5 | Location details | ✅ | Hours, address + directions, condition meters, sample-busyness chart, tags; official source/access notes for four additions and closed UGL |
| 6 | Review management | ✅ | Edit / delete with confirmation, on the spot page and on "My reviews" |

## Ownership by role

| Member | Owns | Main files |
|---|---|---|
| Zisu: auth | Sign-up/login flow, sessions, profile/username, password reset (TODO) | `AuthContext.tsx`, `AuthPage.tsx`, `middleware/auth.js`, `profiles` table |
| Adrian: API + DB | Schema, RLS, repositories, API errors, deployment | `supabase/schema.sql`, `server/src/app.js`, `repositories/` |
| Steve: directory, search, filter | Seed data accuracy, filter/sort logic, filter UI, map | `data/locations.js`, `services/locations.js`, `FilterPanel.tsx`, `MapView.tsx`, `SpotList.tsx` |
| Darwin: ratings + reviews | Review form/list, aggregation, edit/delete | `ReviewForm.tsx`, `ReviewItem.tsx`, `routes/reviews.js`, `location_stats` |
| Honne: UI/UX, responsiveness, testing | Design system, accessibility, heuristic evaluation, usability tests | `index.css`, `components/ui.tsx`, `docs/heuristic-evaluation.md`, `server/test/` |

## Suggested timeline

Adjust to the real course deadlines. **Keep a full week for the heuristic evaluation and the revision.**

| Week | Goal |
|---|---|
| 1 | Everyone runs the app locally; create the Supabase project; verify the seed spots (coordinates, hours, photos) |
| 2 | Part B functional prototype: search/filter, spot details, submit a review working end to end |
| 3 | Polish and fill gaps (see backlog); deploy (frontend on Vercel/Netlify, API on Render/Railway) |
| 4 | **Heuristic evaluation round 1**: 3–5 evaluators, log the findings |
| 5 | **Revision**: fix severity 3–4 issues, re-evaluate (round 2), document before/after with screenshots |
| 6 | Final testing on phone and desktop, demo prep, presentation |

## UX decisions already in the scaffold

- **Few pages.** The map and list stay on one screen; spot details open in the sidebar, not a new page (proposal §8).
- **Mobile.** One pane at a time with a floating "Show map / Show list" toggle; touch targets ≥ 40 px; 16 px inputs (no iOS zoom).
- **Plain language.** Scores show as words ("Silent", "Every seat") instead of bare numbers.
- **Quick filters** for the most common needs (Quiet, Outlets, Strong Wi-Fi, Not packed now, Near me); the rest is under "More filters", with a count of active filters.
- **Filters in the URL**, so back/forward, reload, and sharing a link all work.
- **System status.** Loading spinners, "Showing X of Y spots", toasts after saving or deleting, "Updating…" while results refresh.
- **Error prevention and recovery.** Delete needs a confirmation; review fields are validated before sending; friendly auth errors; an empty-results state with "Clear all filters"; a retry button on network errors; an error boundary instead of a blank page.
- **Accessibility.** Labeled inputs, radio-group star picker, `aria-pressed` chips, skip link, visible focus rings, reduced-motion support, Illinois orange darkened for text contrast.

## Backlog / next steps

- [x] Add four sourced places and archive closed UGL without deleting review history; see [source notes](location-sources.md)
- [ ] Verify the remaining original spots: coordinates, real hours, photos (`image_url`)
- [ ] Password reset ("Forgot password?") and a profile page to change the username
- [ ] Spot photos on cards and the detail page
- [ ] "Open now", based on structured hours instead of a text field
- [ ] Review sorting (newest / highest) and pagination when there are many reviews
- [ ] Rate limiting on review writes (`express-rate-limit`)
- [ ] Frontend component tests (Vitest + Testing Library) for FilterPanel and ReviewForm
- [ ] Deploy: set `VITE_API_URL` on the frontend and `CORS_ORIGINS` on the API
