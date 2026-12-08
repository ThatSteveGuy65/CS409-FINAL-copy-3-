# Building hours and classroom schedules

This feature was implemented independently for Illinois Spaces. The idea of showing classroom schedule gaps was inspired by illiniSpots; no illiniSpots source code, database schema, datasets, or UI assets were copied. Our importer reads the university's public sources directly.

## Using it

Open any spot to see **Hours & classroom schedules**. The date and time controls use `America/Chicago`, including daylight saving time. **Now** restores the campus clock and updates every minute. Expand **Next 7 days** for date-specific opening hours. Buildings with imported classrooms also have room search, an optional filter for gaps of at least 30 minutes at the selected time, and expandable class schedules.

The initial December 8, 2026 import covers all 186 Fall 2026 subjects and 109 rooms:

| Existing location | Rooms in Course Explorer |
| --- | ---: |
| Campus Instructional Facility | 23 |
| Siebel Center for Computer Science | 8 |
| Electrical & Computer Engineering Building | 29 |
| Business Instructional Facility | 21 |
| Lincoln Hall | 24 |
| Siebel Center for Design | 4 |

These are rooms appearing in the published class schedule, including instructional labs and specialized rooms. They are **not a list of rooms authorized for drop-in study**. One ECE room has unresolved meeting times; its gaps are suppressed. Library study-room reservations are not imported in this version.

## Sources and limits

- Classes: [official Course Explorer API](https://courses.illinois.edu/cisapp/), one cascading request per subject, three concurrent requests, retries and timeouts. All subjects must succeed before replacing the snapshot. Individual section dates, weekdays, and cancellations are respected. Overlapping/cross-listed classes are merged when calculating gaps. Only course labels, room identifiers and meeting times/dates are retained.
- Academic calendar: [Fall 2026 calendar](https://registrar.illinois.edu/fall-2026-academic-calendar/). Gaps are suppressed outside the configured teaching dates, during breaks, for unresolved rooms, and after 14 days without a class refresh. Exams, events, informal use, room restrictions and physical occupancy are not included. Reading day and finals therefore show unconfirmed classroom availability.
- Libraries: [University Library hours](https://www.library.illinois.edu/library-hours/) and its public directory API. Six existing libraries/spaces have exact dates, including overnight openings and closure days. The importer fetches yesterday plus the next three weeks. Unknown or “to be announced” hours stay unknown. Library snapshots older than three days no longer assert open/closed status.
- Academic/public buildings: [Facility Scheduling building hours](https://financeadmin.illinois.edu/facility-scheduling-and-resources/daily-event-summaries/). Regular hours are verified for November 30–December 10, 2026; exam-week hours for December 11–17 are separate. They do not silently repeat into winter break or a new semester.
- ARC: [Campus Recreation hours](https://campusrec.illinois.edu/facilities/hours), including the December 18–January 18 closure. The room-access note links to construction and membership details.
- Altgeld Mathematics Library: [current renovation notice](https://www.library.illinois.edu/mtx/). The old Altgeld location displays a closure note; the library directory's hours belong to its relocated services and are deliberately not applied to Altgeld. This does not delete its location or reviews.
- Main Quad is outdoor space and does not get an invented building-hours schedule.

`server/src/data/schedule-config.json` contains reviewed building-hour periods, access notes, aliases in the importer, and the academic calendar. A maintainer must review and extend these periods each semester and when the university posts changes. Automated imports refresh class meetings and library hours; they do not parse or automatically approve new building-hours PDFs. Every source is linked from the interface. Missing coverage is shown explicitly.

The existing “Usually busy” chart is still sample data. It does not determine the new open/closed labels or class gaps.

## Local use

The committed `server/src/data/schedules.json` makes the feature work immediately without a database migration. It contains public university data, not credentials. The backend reads it independently of the locations/reviews repository. Missing remote tables or remote outages fall back to this snapshot, with the same freshness checks.

Refresh locally with Python 3.9+ (standard library only):

```bash
npm run schedules:import -w server -- --year 2026 --term fall
```

For just library hours and the reviewed building configuration, retain the existing classes:

```bash
npm run schedules:import -w server -- --hours-only
```

Imports are atomic: partial downloads do not replace the previous file. The API caches snapshots for five minutes; restart the backend to see a local refresh immediately. No calls to Course Explorer are made from user browsers or on individual page views.

## Enable shared refresh through Supabase

Project setup verified December 8, 2026: the migration below has been applied to the shared `illinois-spaces` Supabase project and the complete 109-room snapshot has been uploaded. Existing locations, reviews and profiles were unchanged. Direct public-key access to the new table is blocked. Both required GitHub Actions secrets are configured in `ThatSteveGuy65/CS409-FINAL-copy-3-`. The workflow still needs to be committed/pushed before scheduled runs can begin; the website has not been deployed by this setup.

1. Run `supabase/schedules.sql` once in your project's SQL editor. This adds only `schedule_snapshots`; no location, review, profile or auth changes. RLS is enabled and anonymous/authenticated database roles have no table access. The existing server-only service role reads and writes it.
2. Preview the import and upload it using the existing ignored `server/.env`:

   ```bash
   npm run schedules:publish -w server -- --dry-run
   npm run schedules:publish -w server
   ```

3. In this repository's GitHub Actions secrets, configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the backend environment. Never put the service key in `client/.env`, a `VITE_` variable, a workflow file, or a commit.
4. Commit/push the workflow and source changes. Run **Actions → Refresh university schedules → Run workflow** once to verify setup. It then refreshes daily at 11:23 UTC, and publishes only after the complete import succeeds. It does not deploy the website or commit generated data to the repository.

The backend adopts a newer remote snapshot within five minutes. Website deployment remains a separate team step. On a new project without this setup, only the bundled local snapshot is available. On the shared project above, remote reads work now; automatic refresh starts after the workflow is pushed.

## API and verification

`GET /api/locations/:id/schedule?date=2026-12-08&time=12:00` is public. Missing date/time defaults to the campus clock. Dates must be real calendar dates; time uses `HH:mm`. Unknown spots return 404 and archived spots return 409. Responses contain date-specific hours, seven upcoming days, source links, imported room meetings and gaps. Minute offsets may exceed 1440 for overnight building hours. Classroom gaps never extend past the selected day.

Run:

```bash
npm test
python3 -m unittest discover -s server/test -p '*_test.py'
npm run build
```

Tests cover boundary times, overlaps, overnight hours, daylight saving, partial-term classes, unresolved meetings, expired data, breaks/finals, invalid input, API access and existing review ownership/lifecycle behavior. Review tests use an in-memory repository and do not write to the shared Supabase database.
