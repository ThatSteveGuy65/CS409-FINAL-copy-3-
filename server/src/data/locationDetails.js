// Editorial facts checked against the linked university pages on 2026-12-08.
// Kept outside database rows so existing Supabase projects need no schema change.
export const locationDetails = {
  'undergrad-library': {
    archived: true,
    sourceUrl: 'https://www.library.illinois.edu/geninfo/uglupdates/',
    accessNotes: 'Closed to the public since May 13, 2022. Try the Orange Room in the Main Library instead.',
    checkedAt: '2026-12-08',
  },
  'altgeld-math-library': {
    sourceUrl: 'https://www.library.illinois.edu/mtx/',
    accessNotes: 'Closed to the public during the Altgeld Hall renovation. The collection is in the Main Library stacks (1 East), and library staff, course reserves and unbound journals are at Grainger Engineering Library.',
    checkedAt: '2026-12-08',
  },
  'orange-room': {
    sourceUrl: 'https://www.library.illinois.edu/tlas/spaces/',
    accessNotes: 'Rooms 100 and 112 on the first floor of the Main Library. Group study rooms can be reserved through the library.',
    checkedAt: '2026-12-08',
  },
  'siebel-center-design': {
    sourceUrl: 'https://designcenter.illinois.edu/aboutscd/faq',
    accessNotes: 'Lobbies offer shared seating. University email is required for room reservations; labs and studios have separate access rules and hours.',
    checkedAt: '2026-12-08',
  },
  'music-performing-arts-library': {
    sourceUrl: 'https://www.library.illinois.edu/mpal/',
    accessNotes: 'Room 1300 in the Music Building. Automatic doors are available on Nevada and Oregon Streets. Ask the first-floor desk for help accessing second-floor materials.',
    checkedAt: '2026-12-08',
  },
  'ricker-library': {
    sourceUrl: 'https://www.library.illinois.edu/arx/visiting/',
    accessNotes: 'Room 208 on the second floor of the Architecture Building. The accessible entrance is on Gregory Street; take the elevator to the second floor.',
    checkedAt: '2026-12-08',
  },
};
