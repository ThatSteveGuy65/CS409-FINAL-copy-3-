# Illinois Spaces: design explanation

Illinois Spaces helps UIUC students choose where to study between classes. A place can be nearby but unsuitable because it is noisy, lacks outlets, or has no seats. The app combines a campus map with searchable cards, plain-language condition scores, and student reviews.

## Main flow

Students browse without an account, narrow results with search and quick filters, then open details without losing the surrounding map. The detail page includes hours, address/directions, conditions, and reviews. The four new directory entries also provide source links and practical room/access information. A signed-in student can post one review per location and later edit or delete it. Community averages replace the starting estimates when reviews exist.

## Interface decisions

- Desktop shows list/detail and map together; phones switch between panes with a persistent map/list button.
- Illinois blue and orange connect the interface to campus. Cards group comparable facts; words such as “Quiet” and “Many” make scores understandable.
- Filters are encoded in the URL, supporting reload, browser navigation, and shared searches. Empty results offer a clear-filters action.
- Login is required at the write boundary. Save/delete feedback and inline validation explain the result of actions; deletion requires confirmation.
- Native labeled radio inputs support keyboard rating selection. Anchoring the visually hidden inputs inside their visible labels prevents browser focus from unexpectedly scrolling the page.
- Busyness is labeled as sample data. It is not a live occupancy feed or reliable open-now status. Official source links let students check changing information.

## Evaluation-driven revisions

The observed review-form failure made selecting a rating scroll the explorer out of position. Adding a positioned parent to each rating label restored normal mouse and keyboard behavior. A directory review also found that UGL, closed since 2022, appeared available. It is now archived from discovery while its ID and review history remain available. Sample busyness badges no longer imply confirmed opening hours. See [the evaluation log](heuristic-evaluation.md) for evidence and remaining checks; no independent evaluator study is claimed.

## Technical design

React/TypeScript and Tailwind render the frontend; Leaflet displays OpenStreetMap tiles. An Express API validates filters and review payloads with Zod. Supabase provides PostgreSQL storage and email/password authentication. The browser sends a bearer token; the API verifies it and checks ownership before review mutations. The service key stays on the backend. Aggregate review values are refreshed after successful mutations so details and discovery show updated scores.

An in-memory repository supports isolated tests. Tests exercise validation, search/filter/distance behavior, review CRUD and ownership, and archived-location handling. The production frontend type-checks and builds. These tests complement browser checks; they do not replace testing the final deployed service.

## Remaining limitations

Busyness and initial scores are estimates, walking distance uses a straight-line calculation, and most original location hours still need verification. Photos, structured opening hours, password recovery, and review pagination remain future work. Independent human evaluation, the final recording, and hosted smoke testing must be completed by the team before submission.
