# Demo and submission preparation

Target recording: **2 minutes 40 seconds**, leaving room below the course's three-minute maximum. Course reference: [CS409 final project](https://cs409-fa25.github.io/fa-26/). The supplied `/project/` deep link returned 404 during review; the project requirements were readable in the course app's published bundle. Confirm submission links and dates in the course UI.

## Recording script

| Time | Show | Suggested narration |
|---|---|---|
| 0:00–0:15 | Explorer, list and campus map | “Illinois Spaces helps UIUC students find a study spot that fits their next study session. Instead of guessing where to go, they can compare noise, outlets, Wi-Fi, and student experiences.” |
| 0:15–0:40 | Quiet and Outlets filters; clear; search Orange Room | “Search and quick filters narrow the list and map together. The URL keeps the filters, so a student can reload or share the same search.” |
| 0:40–1:00 | Orange Room details and official link | “Details explain where to go and what to expect. We added four campus spaces, source links, and room/access notes. Hours can change, so the official page is available before a visit.” |
| 1:00–1:35 | Existing signed-in demo account; fill and submit one genuine review | “Students sign in to contribute. A review includes an overall rating and four study conditions. After saving, the review and community averages update. Each account gets one review per spot.” |
| 1:35–1:55 | Edit the same review, then delete with confirmation | “Students control their own reviews. They can edit or remove them, while the API prevents changing another student's review.” |
| 1:55–2:15 | Phone-sized explorer, map/list toggle, then review controls | “On smaller screens, a map/list toggle keeps both views usable. During evaluation, selecting ratings made the page jump. We fixed the hidden inputs' positioning and retested mouse and keyboard selection.” |
| 2:15–2:40 | Busyness sample label, then brief evaluation/design document | “We also corrected the closed Undergraduate Library listing and clarified that busyness is sample data. React powers the interface, Express handles the API, and Supabase stores reviews and verifies sign-ins. The evaluation log records observed issues, revisions, and remaining checks.” |

Use a spot the presenter has actually visited and a genuine short observation. For a rehearsal, use a disposable development database; do not add invented student reviews to the shared project. Do not record passwords, keys, or account settings. The script is prepared; **no video has been recorded or uploaded by this update**.

## Submission checklist

- [x] Prepare [design explanation](design-explanation.md).
- [x] Record observed findings and revisions in [evaluation log](heuristic-evaluation.md).
- [x] Prepare narration and shot list above.
- [ ] Have teammates/classmates perform the evaluation tasks; record their actual names, dates, observations, and retest results.
- [ ] Commit and push the reviewed code/documentation; verify the repository link and course staff access according to course instructions.
- [ ] Deploy frontend and API (Honne is handling deployment).
- [ ] Verify hosted login, create/edit/delete, a second browser's view after refresh, search, and mobile navigation.
- [ ] Record/export the ≤3-minute demo and check playback/link access.
- [ ] Submit repository, hosted app, video, and design/evaluation explanation through the course submission page.

Deployment reminder: GitHub stores code; the API and Supabase provide persistence. Teammates need their local environment configuration; the deployed frontend/API need their own environment settings. Never commit the server secret. Hosting and submission are not completed by these local changes.
