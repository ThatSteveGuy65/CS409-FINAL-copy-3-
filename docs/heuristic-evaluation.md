# Heuristic evaluation: Illinois Spaces

The course requires a heuristic evaluation **with at least one revision**. This document records assistant-assisted inspection and regression checks on December 8, 2026, including Honne's reported review-form glitch. **Independent teammate/classmate evaluations have not yet been collected.** The following is the proposed process for that human evaluation, not a claim that it has happened:

1. **Round 1.** 3–5 evaluators (teammates who did not build that screen, and ideally classmates) each go through the tasks below alone and log every issue against Nielsen's 10 heuristics.
2. **Merge.** Combine the logs, remove duplicates, and agree on a severity for each issue.
3. **Revise.** Fix all severity 3–4 issues and as many 2s as time allows. Take before/after screenshots.
4. **Round 2.** Re-evaluate the revised build and confirm the fixes. Record any new issues.

## Evaluation tasks

Do each task on a **phone-sized screen** and on a **desktop**.

1. Find a quiet spot with outlets; distinguish sample busyness from live availability and check official hours before visiting.
2. Find the closest study spot to where you are.
3. Open a spot and decide, from its details alone, whether you'd study there at 3 pm.
4. Create an account and write a review for a spot.
5. Edit that review, then delete it.
6. Share a filtered search with a friend (copy the URL) and check that it opens the same way.

## Severity scale

| Score | Meaning |
|---|---|
| 0 | Not a usability problem |
| 1 | Cosmetic: fix if time allows |
| 2 | Minor: low priority |
| 3 | Major: important to fix |
| 4 | Catastrophe: must fix before release |

## Nielsen's 10 heuristics (with prompts for this app)

| # | Heuristic | What to look for here |
|---|---|---|
| H1 | Visibility of system status | Do you always know when results are loading, saved, or failed? Is "busy now" clear? |
| H2 | Match between system and the real world | Are labels in student language ("Every seat" vs "5")? Do campus names match what students say? |
| H3 | User control and freedom | Can you easily clear filters, go back from a spot, cancel an edit? |
| H4 | Consistency and standards | Same words, colors, and buttons for the same things everywhere? |
| H5 | Error prevention | Can you accidentally delete a review or submit a half-finished one? |
| H6 | Recognition rather than recall | Are active filters visible? Do you have to remember what each score means? |
| H7 | Flexibility and efficiency of use | Quick filters for common needs? Keyboard use? Shareable URLs? |
| H8 | Aesthetic and minimalist design | Is anything on a card or the detail page unnecessary? |
| H9 | Help users recognize, diagnose, and recover from errors | Are errors in plain language, and do they say what to do next? |
| H10 | Help and documentation | Is it clear what the scores and the "sample data" busyness mean? |

## Round 1 findings

| ID | Screen / task | Heuristic | Issue | Severity | Evaluator(s) | Proposed fix |
|---|---|---|---|---|---|---|
| R1-01 | Write review | H3, H7 | Selecting stars/condition radios scrolled the explorer out of position, leaving blank/cut-off content. Reproduced before the fix. | 3 | Honne reported; Codex reproduced | Position hidden radio inputs relative to their visible labels. |
| R1-02 | Browse / choose a place | H2, H5 | UGL appeared as an available library despite its official 2022 closure. | 3 | Codex source inspection | Archive from discovery; keep its ID/history and show closure information. |
| R1-03 | Interpret busyness | H1, H10 | “Not busy,” “Likely closed,” and “Not packed now” could imply live or confirmed information even though the values are synthetic. | 2 | Codex UI/code inspection | Label badges/filter/sort as sample data; stop presenting zero samples as confirmed closure. |
| R1-04 | Compare cards | H6 | Long location names were truncated; new busyness badges wrapped awkwardly in narrow cards. | 1 | Codex browser inspection at 390px | Allow names to wrap and keep badges together. |

## Revisions made

| Finding | Change made | Commit / PR | Before → after screenshot |
|---|---|---|---|
| R1-01 | `relative` positioning on StarInput/ScaleInput labels | `2ca04b9` | Reproduced and visually retested; no before screenshot saved |
| R1-02 | Archive metadata, discovery exclusion, new-review guard, closure notice; four sourced alternative locations | Current directory update | API tests and official-source comparison; see [sources](location-sources.md) |
| R1-03 | Sample labels across cards/detail/filter/sort and accessible chart caption; campus time instead of browser-local time | Current directory update | Updated labels observed in the browser |
| R1-04 | Wrapped card names; nonwrapping badges | Current directory update | Desktop preview confirmed full names and intact badges for both Siebel locations |

## Round 2 verification

| Finding | Fixed? | Notes / new issues |
|---|---|---|
| R1-01 | Yes, observed controls | Desktop mouse/keyboard checks passed earlier. At 390×844, selected four stars then pressed Right to select five; the form stayed in place. Canceled without posting. |
| R1-02 | Automated checks pass; shared update applied | Tests confirm UGL is absent from discovery, its detail/history endpoints remain, and new review POST is rejected. After Honne approved, the five targeted location rows were applied and read back from Supabase. Existing reviews, profiles, and unrelated locations were unchanged. |
| R1-03 | Labels verified | Mobile cards/filter display “sample”; chart caption explicitly says no live occupancy/opening-hours guarantee. Initial scores and busyness remain estimates. |
| R1-04 | Yes, desktop visual retest | Full CS building name wraps and both Siebel locations remain distinguishable; badges stay together. Extended mobile work was deprioritized at Honne's request. |

## Regression evidence

- Backend suite: 18 passing tests at final verification. Includes review create/duplicate/edit/delete, ownership failures, aggregate updates, filtering, distance, archived/new catalog behavior, and editing/deleting historical reviews as their owner. Uses in-memory data and fake test identities, not the shared database.
- Frontend: TypeScript check and production build passed; existing bundle-size warning remains.
- Earlier desktop browser checks: search Grainger, Quiet filter, library category, alphabetical sorting, map pin → details, and My reviews navigation worked. Those counts were checked against the original 14-row catalog.
- Responsive browser check before the database update: 390px Quiet filter returned 6 of 13 active spots then seeded (UGL hidden; four additions not yet seeded); map toggle and Grainger pin opened details; rating mouse/keyboard behavior stayed stable; unsaved test review canceled.
- Isolated desktop preview (in-memory): 17 active spots; Orange Room search returned one result and displayed the official link/access notes; Siebel search returned both distinct buildings with full names; UGL detail showed closure and preserved the history page. Targeted seed dry-run validated all five intended rows, and invalid arguments were rejected before any write.
- No real Supabase review was created/edited/deleted during these checks. Multi-browser persistence after a real write and final hosted smoke tests remain team tasks.

## Summary for the final report

- Evaluators and dates: Honne's reported issue plus Codex-assisted inspection, December 8, 2026. Add actual independent evaluators when they complete the tasks.
- Issues: two severity-3, one severity-2, one severity-1 finding.
- Revisions: four implemented and checked as described above. Shared catalog update applied with Honne's approval on December 8, 2026: 18 stored locations, including 17 active places and the archived UGL record. All 4 existing reviews and 3 profiles were verified unchanged.
- Biggest change: rating controls no longer shift the page during selection, restoring the central contribution flow. Archiving UGL also prevents recommending a library that is no longer available.
