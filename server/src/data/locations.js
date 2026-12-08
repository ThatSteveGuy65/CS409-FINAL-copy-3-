// Seed study locations around the UIUC campus.
//
// Coordinates are approximate building destinations. Busyness and baseline
// scores are prototype estimates, not live measurements. The `hours` text is a
// dated summary checked against official sources on 2026-12-08; the
// date-specific schedule (schedule-config.json / schedules.json) is the source
// of truth. See docs/location-sources.md.
//
// Scores are 1–5:
//   noise   1 silent … 5 loud
//   outlets 1 none … 5 at every seat
//   wifi    1 poor … 5 excellent
//   seating 1 hard to find a seat … 5 always open

/**
 * Builds a 24-value "typical busyness" curve (0–100 per hour).
 * Closed hours are 0; the curve rises toward `peak` at `peakHour`.
 */
function busyCurve({ open = 7, close = 24, peakHour = 14, peak = 80, spread = 4 }) {
  return Array.from({ length: 24 }, (_, h) => {
    const isOpen = close > open ? h >= open && h < close : h >= open || h < close;
    if (!isOpen) return 0;
    const distance = Math.min(Math.abs(h - peakHour), 24 - Math.abs(h - peakHour));
    const value = peak * Math.exp(-(distance ** 2) / (2 * spread ** 2));
    return Math.max(5, Math.round(value));
  });
}

export const seedLocations = [
  {
    id: 'grainger-library',
    name: 'Grainger Engineering Library',
    category: 'library',
    description:
      'Large engineering library on the Bardeen Quad. Upper floors are quiet; the first floor and basement allow group work.',
    address: '1301 W Springfield Ave, Urbana',
    lat: 40.1125,
    lng: -88.2269,
    hours: 'Hours vary by date; check the official library page',
    noise: 2, outlets: 4, wifi: 5, seating: 3,
    seating_types: ['tables', 'desks', 'study-rooms'],
    scenery_tags: ['modern', 'natural-light'],
    busy_times: busyCurve({ open: 0, close: 24, peakHour: 15, peak: 90, spread: 5 }),
  },
  {
    id: 'main-library',
    name: 'Main Library',
    category: 'library',
    description:
      'Historic main library with grand reading rooms. Very quiet, beautiful architecture, fewer outlets in the older rooms.',
    address: '1408 W Gregory Dr, Urbana',
    lat: 40.1047,
    lng: -88.229,
    hours: 'Hours vary by date; check the official library page',
    noise: 1, outlets: 2, wifi: 4, seating: 4,
    seating_types: ['tables', 'desks'],
    scenery_tags: ['historic', 'natural-light'],
    busy_times: busyCurve({ open: 8, close: 22, peakHour: 14, peak: 60 }),
  },
  {
    id: 'undergrad-library',
    name: 'Undergraduate Library (closed)',
    category: 'library',
    description:
      'The former Undergraduate Library closed to the public in May 2022. This listing is retained for review history.',
    address: '1402 W Gregory Dr, Urbana',
    lat: 40.1046,
    lng: -88.2272,
    hours: 'Permanently closed as a study library',
    noise: 3, outlets: 4, wifi: 4, seating: 2,
    seating_types: ['tables', 'study-rooms', 'couches'],
    scenery_tags: ['cozy'],
    busy_times: Array(24).fill(0),
  },
  {
    id: 'illini-union',
    name: 'Illini Union',
    category: 'union',
    description:
      'The student union on the north end of the Main Quad. Lots of lounges and food nearby, busy around lunch.',
    address: '1401 W Green St, Urbana',
    lat: 40.1092,
    lng: -88.2272,
    hours: 'Fall 2026 building hours (through Dec 10): daily 7am–11pm',
    noise: 4, outlets: 3, wifi: 4, seating: 3,
    seating_types: ['tables', 'couches', 'booths'],
    scenery_tags: ['historic', 'food-nearby'],
    busy_times: busyCurve({ open: 6, close: 24, peakHour: 12, peak: 90, spread: 3 }),
  },
  {
    id: 'siebel-center-cs',
    name: 'Thomas M. Siebel Center for Computer Science',
    category: 'academic',
    description:
      'CS building with open atrium seating, whiteboards, and a basement lounge. Great outlets; can get loud between classes.',
    address: '201 N Goodwin Ave, Urbana',
    lat: 40.1138,
    lng: -88.2249,
    hours: 'Fall 2026 building hours (through Dec 10): daily 7am–9:30pm, east and west doors only',
    noise: 3, outlets: 5, wifi: 5, seating: 3,
    seating_types: ['tables', 'couches', 'whiteboards'],
    scenery_tags: ['modern', 'natural-light'],
    busy_times: busyCurve({ open: 7, close: 24, peakHour: 13, peak: 75 }),
  },
  {
    id: 'cif',
    name: 'Campus Instructional Facility (CIF)',
    category: 'academic',
    description:
      'Newer classroom building with bright open study areas and plenty of outlets. Busy at class changes.',
    address: '1405 W Springfield Ave, Urbana',
    lat: 40.1123,
    lng: -88.2284,
    hours: 'Fall 2026 building hours (through Dec 10): Mon–Thu 7am–11pm, Fri 7am–9pm, Sat 9am–9pm, Sun noon–11pm',
    noise: 3, outlets: 5, wifi: 5, seating: 3,
    seating_types: ['tables', 'booths', 'whiteboards'],
    scenery_tags: ['modern', 'natural-light'],
    busy_times: busyCurve({ open: 7, close: 23, peakHour: 12, peak: 80, spread: 3 }),
  },
  {
    id: 'funk-aces-library',
    name: 'Funk ACES Library',
    category: 'library',
    description:
      'Quiet library on the south side of campus with big windows and comfortable chairs. Rarely packed.',
    address: '1101 S Goodwin Ave, Urbana',
    lat: 40.1027,
    lng: -88.2253,
    hours: 'Hours vary by date; check the official library page',
    noise: 1, outlets: 3, wifi: 4, seating: 5,
    seating_types: ['tables', 'couches', 'desks'],
    scenery_tags: ['natural-light', 'views', 'cozy'],
    busy_times: busyCurve({ open: 8, close: 24, peakHour: 15, peak: 45 }),
  },
  {
    id: 'bif',
    name: 'Business Instructional Facility (BIF)',
    category: 'academic',
    description:
      'Bright atrium with café, booths, and group tables. Social atmosphere; good for group projects.',
    address: '515 E Gregory Dr, Champaign',
    lat: 40.1028,
    lng: -88.2305,
    hours: 'Fall 2026 building hours (through Dec 10): Mon–Thu 6am–midnight, Fri–Sat 6am–8pm, Sun 10am–midnight',
    noise: 4, outlets: 4, wifi: 5, seating: 2,
    seating_types: ['tables', 'booths'],
    scenery_tags: ['modern', 'natural-light', 'food-nearby'],
    busy_times: busyCurve({ open: 7, close: 23, peakHour: 11, peak: 85, spread: 3 }),
  },
  {
    id: 'main-quad',
    name: 'Main Quad',
    category: 'outdoor',
    description:
      'The heart of campus. Great on warm days with a blanket or on a bench — no outlets, weather permitting.',
    address: 'Main Quad, Urbana',
    lat: 40.1074,
    lng: -88.2272,
    hours: 'Always open (weather permitting)',
    noise: 3, outlets: 1, wifi: 3, seating: 5,
    seating_types: ['outdoor', 'benches'],
    scenery_tags: ['outdoor', 'views', 'natural-light'],
    busy_times: busyCurve({ open: 0, close: 24, peakHour: 13, peak: 60, spread: 3 }),
  },
  {
    id: 'altgeld-math-library',
    name: 'Altgeld Hall Mathematics Library',
    category: 'library',
    description:
      'The Mathematics Library in historic Altgeld Hall is closed to the public during the Altgeld Hall renovation.',
    address: '1409 W Green St, Urbana',
    lat: 40.1093,
    lng: -88.2283,
    hours: 'Closed to the public for renovation',
    noise: 1, outlets: 2, wifi: 4, seating: 4,
    seating_types: ['tables', 'desks'],
    scenery_tags: ['historic', 'cozy'],
    busy_times: Array(24).fill(0),
  },
  {
    id: 'ece-building',
    name: 'Electrical & Computer Engineering Building',
    category: 'academic',
    description:
      'Modern net-zero building with study nooks on every floor and lots of outlets.',
    address: '306 N Wright St, Urbana',
    lat: 40.1149,
    lng: -88.228,
    hours: 'Fall 2026 building hours (through Dec 10): Mon–Fri 7:30am–10pm, Sat 7:30am–5pm, Sun closed',
    noise: 2, outlets: 5, wifi: 5, seating: 4,
    seating_types: ['tables', 'desks', 'couches'],
    scenery_tags: ['modern', 'natural-light'],
    busy_times: busyCurve({ open: 7, close: 23, peakHour: 14, peak: 60 }),
  },
  {
    id: 'lincoln-hall',
    name: 'Lincoln Hall',
    category: 'academic',
    description:
      'Renovated historic building on the Quad with a sunny atrium and hallway seating.',
    address: '702 S Wright St, Urbana',
    lat: 40.1066,
    lng: -88.2283,
    hours: 'Fall 2026 building hours (through Dec 10): Mon–Sat 7am–11pm, Sun noon–11pm',
    noise: 3, outlets: 3, wifi: 4, seating: 3,
    seating_types: ['tables', 'benches'],
    scenery_tags: ['historic', 'natural-light'],
    busy_times: busyCurve({ open: 7, close: 22, peakHour: 11, peak: 70, spread: 3 }),
  },
  {
    id: 'arc',
    name: 'Activities and Recreation Center (ARC)',
    category: 'recreation',
    description:
      'Rec center with lounge seating near the entrance. Handy before or after a workout; not quiet.',
    address: '201 E Peabody Dr, Champaign',
    lat: 40.1014,
    lng: -88.236,
    hours: 'Fall 2026 (through Dec 17): Mon–Thu 6am–11pm, Fri 6am–10pm, Sat–Sun 9am–10pm; closed Dec 18–Jan 18',
    noise: 4, outlets: 2, wifi: 4, seating: 4,
    seating_types: ['couches', 'tables'],
    scenery_tags: ['modern'],
    busy_times: busyCurve({ open: 6, close: 23, peakHour: 17, peak: 70 }),
  },
  {
    id: 'krannert-center',
    name: 'Krannert Center Lobby',
    category: 'cafe',
    description:
      'Spacious, calm lobby of the performing arts center with a café. Quiet in the daytime when there are no shows.',
    address: '500 S Goodwin Ave, Urbana',
    lat: 40.108,
    lng: -88.2223,
    hours: 'Fall 2026 building hours (through Dec 10): daily 7am–11pm',
    noise: 2, outlets: 2, wifi: 3, seating: 5,
    seating_types: ['tables', 'couches'],
    scenery_tags: ['views', 'natural-light', 'food-nearby'],
    busy_times: busyCurve({ open: 10, close: 22, peakHour: 19, peak: 50 }),
  },
  {
    id: 'orange-room',
    name: 'Orange Room · Main Library',
    category: 'library',
    description: 'First-floor Main Library space for individual and group study, with tables, power outlets, and reservable study rooms.',
    address: '1408 W Gregory Dr, Rooms 100 & 112, Urbana',
    lat: 40.1047044,
    lng: -88.2290104,
    hours: 'Hours vary by date; check the official library page',
    noise: 4, outlets: 4, wifi: 4, seating: 3,
    seating_types: ['tables', 'study-rooms'],
    scenery_tags: ['natural-light'],
    busy_times: busyCurve({ open: 8, close: 22, peakHour: 15, peak: 80 }),
  },
  {
    id: 'siebel-center-design',
    name: 'Siebel Center for Design',
    category: 'academic',
    description: 'Collaborative campus space with lobby tables, couches, and whiteboards. Shared areas can also host events.',
    address: '1208 S Fourth St, Champaign',
    lat: 40.102556,
    lng: -88.233175,
    hours: 'Fall/spring: daily 7am–midnight; closed on university holidays and academic breaks. Summer: 8am–6pm.',
    noise: 3, outlets: 3, wifi: 4, seating: 3,
    seating_types: ['tables', 'couches', 'whiteboards'],
    scenery_tags: ['modern', 'natural-light'],
    busy_times: busyCurve({ open: 7, close: 24, peakHour: 15, peak: 75 }),
  },
  {
    id: 'music-performing-arts-library',
    name: 'Music and Performing Arts Library',
    category: 'library',
    description: 'Study and research spaces in the Music Building, with study tables and rooms alongside music, theatre, and dance collections.',
    address: '1114 W Nevada St, Room 1300 Music Building, Urbana',
    lat: 40.106597,
    lng: -88.222940,
    hours: 'Hours vary by date; check the official library page',
    noise: 2, outlets: 3, wifi: 4, seating: 3,
    seating_types: ['tables', 'study-rooms'],
    scenery_tags: [],
    busy_times: busyCurve({ open: 9, close: 21, peakHour: 14, peak: 55 }),
  },
  {
    id: 'ricker-library',
    name: 'Ricker Library of Architecture and Art',
    category: 'library',
    description: 'Second-floor library in the historic Architecture Building, with reading tables and art and architecture collections.',
    address: '608 E Lorado Taft Dr, Room 208 Architecture Building, Champaign',
    lat: 40.102977,
    lng: -88.229511,
    hours: 'Hours vary by date; check the official library page',
    noise: 2, outlets: 2, wifi: 4, seating: 3,
    seating_types: ['tables'],
    scenery_tags: ['historic'],
    busy_times: busyCurve({ open: 9, close: 19, peakHour: 14, peak: 50 }),
  },
];
