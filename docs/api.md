# Illinois Spaces REST API

Base path: `/api`. JSON in and out. Successful responses use `{ "data": ... }`; errors use
`{ "error": { "message": "...", "details"?: {...} } }`.

Auth: send `Authorization: Bearer <Supabase access token>` on endpoints marked 🔒.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | | Liveness check and which store is active (`supabase` / `memory`) |
| GET | `/locations` | | List, filter, and sort study spots |
| GET | `/locations/:id` | | One spot with sampled busyness (and distance, if `lat`/`lng` given) |
| GET | `/locations/:id/reviews` | | Reviews for a spot, newest first |
| POST | `/locations/:id/reviews` | 🔒 | Create your review (one per user per spot) |
| PUT | `/reviews/:id` | 🔒 owner | Replace your review |
| DELETE | `/reviews/:id` | 🔒 owner | Delete your review |
| GET | `/me/reviews` | 🔒 | Your reviews, with the spot name |

## `GET /locations` query parameters

All are optional. List values are comma-separated.

| Param | Example | Meaning |
|---|---|---|
| `q` | `quiet historic` | Every word must appear in the name, description, address, category, or tags |
| `category` | `library,cafe` | Any of: `library, academic, union, cafe, outdoor, recreation` |
| `noiseMax` | `2` | Noise ≤ value (1 silent … 5 loud) |
| `outletsMin` | `4` | Outlets ≥ value (1 none … 5 every seat) |
| `wifiMin` | `4` | Wi-Fi ≥ value (1 poor … 5 excellent) |
| `ratingMin` | `4` | Average rating ≥ value (unrated spots are excluded) |
| `seating` | `couches,booths` | Has **all** listed seating types |
| `scenery` | `natural-light` | Has **all** listed scenery tags |
| `busyMax` | `low` \| `moderate` | Positive sample below that threshold; does not confirm opening hours |
| `lat`, `lng` | `40.109,-88.227` | User position; adds `distanceMeters` and `walkMinutes` |
| `maxWalkMin` | `10` | Walk time ≤ value (needs `lat`/`lng`) |
| `hour` | `14` | Hour (0–23) used for the sample curve; defaults to current America/Chicago time |
| `sort` | `rating` | `recommended` (default), `rating`, `distance` (needs `lat`/`lng`), `quiet`, `least-busy`, `name` |

Response: `{ data: Location[], meta: { count, total, hour } }`.

Discovery and `meta.total` exclude archived locations. Direct detail/review GETs still work for archived IDs. New review POSTs to an archived location return 409; existing reviews remain readable and their owners can edit/delete them.

### Location

```json
{
  "id": "grainger-library",
  "archived": false,
  "name": "Grainger Engineering Library",
  "category": "library",
  "description": "…", "address": "…", "hours": "…",
  "lat": 40.1125, "lng": -88.2269, "imageUrl": null,
  "seatingTypes": ["tables", "desks"], "sceneryTags": ["modern"],
  "busyTimes": [ /* 24 values, 0–100 */ ],
  "rating": 4.5, "reviewCount": 2,
  "noise": 2, "outlets": 4, "wifi": 5, "seating": 3,
  "busyNow": 72, "busyLevel": "high",
  "distanceMeters": 640, "walkMinutes": 8
}
```

`noise`/`outlets`/`wifi`/`seating` are the community averages when `reviewCount > 0`, otherwise the seeded estimates.

Verified entries may also include `sourceUrl`, `accessNotes`, and `checkedAt` (ISO date). `busyNow` and `busyLevel` describe synthetic samples. The legacy `closed` level means the sample is zero, not a verified closed status. Use `archived` for a location known to be permanently unavailable.

## Review body (POST / PUT)

```json
{ "rating": 5, "noise": 1, "outlets": 4, "wifi": 5, "seating": 3, "body": "Silent floor is great." }
```

All scores are integers from 1 to 5. `body` is optional, up to 2000 characters.

## Status codes

`200` OK · `201` created (with a `Location` header) · `204` deleted · `400` invalid input (`details.fieldErrors`) ·
`401` not logged in or session expired · `403` not your review · `404` not found ·
`409` you already reviewed this spot · `500` server error
