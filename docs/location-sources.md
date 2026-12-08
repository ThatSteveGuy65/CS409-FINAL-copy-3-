# Location directory updates

Checked against university websites on December 8, 2026. This is a source review, not an on-site survey. The directory contains 17 active spots and one archived record after seeding. Four new entries extend the original prototype scope.

| Location | Confirmed information | Official sources |
|---|---|---|
| Orange Room | First floor of Main Library, rooms 100/112; individual/group study, tables, outlets, reservable rooms | [Spaces](https://www.library.illinois.edu/tlas/spaces/), [directory and map link](https://www.library.illinois.edu/using-library-spaces/study-space-directory/the-orange-room/) |
| Siebel Center for Design | 1208 S Fourth; lobby seating and collaboration spaces; term-time building hours differ from labs and breaks | [FAQ](https://designcenter.illinois.edu/aboutscd/faq), [spaces](https://designcenter.illinois.edu/thecenter/RoomsAndSpaces), [campus map](https://icap.sustainability.illinois.edu/place/siebel-center-design) |
| Music and Performing Arts Library | Room 1300, 1114 W Nevada; study spaces; accessible entrances on Nevada/Oregon | [Find us](https://www.library.illinois.edu/mpal/about/findus/), [accessibility](https://www.library.illinois.edu/mpal/about/accessibility/), [facilities](https://www.library.illinois.edu/mpal/about/facilities/), [campus map](https://icap.sustainability.illinois.edu/place/music-building) |
| Ricker Library | Room 208, 608 E Lorado Taft; second floor; accessible entrance on Gregory and elevator | [Visit](https://www.library.illinois.edu/arx/visiting/), [campus map](https://icap.sustainability.illinois.edu/place/architecture-building) |
| Former Undergraduate Library | Closed to the public May 13, 2022 | [Closure announcement](https://www.library.illinois.edu/geninfo/uglupdates/) |

New library entries link to changing official hours instead of copying one week's schedule. SCD hours are a dated summary and must still be checked before visiting. Building coordinates come from the official map links; they are approximate destinations, not verified accessible entrances. Orange Room shares the Main Library's building pin.

The 1–5 condition scores are prototype estimates until real reviews replace them. Hourly busyness is synthetic sample data, including its zero values; it cannot establish whether a place is open now. UI badges, filtering, sorting, and the chart identify this limitation. Descriptions, seating types and scenery tags for the original locations have not had an on-site audit.

## December 8, 2026 hours and address check

Every address and the hours text for all 17 active spots were rechecked against official sources:

- Library hours in `schedules.json` match the University Library directory for every date from December 7 to 28.
- Building hours in `schedule-config.json` match the [Fall 2026](https://financeadmin.illinois.edu/wp-content/uploads/2026/11/Fall-2026-Building-Schedule.pdf) and [final exam](https://financeadmin.illinois.edu/wp-content/uploads/2026/11/Fall-2026-Final-Exam-Building-Schedule.pdf) building schedules, and ARC matches [Campus Recreation](https://campusrec.illinois.edu/facilities/hours).
- The ECE Building address was corrected to Urbana ([ECE](https://ece.illinois.edu/about/buildings/ecebuilding)).
- The old `hours` text in `locations.js` was replaced with dated summaries from those sources. Libraries point to the official library page.
- The Altgeld Mathematics Library entry now says it is [closed to the public during the renovation](https://www.library.illinois.edu/mtx/), with zero sample busyness.

Building hours after December 17 are not imported yet. The university has also posted winter break (December 18 to January 18) and spring 2027 building schedules.

UGL keeps its original `undergrad-library` ID. The API excludes it from discovery and rejects new reviews there, while preserving its detail URL and old reviews. Existing review owners can still edit/delete their own history. No location or review is deleted by the seed update.
