// Pure functions for shaping, filtering, and sorting study locations.
// No I/O here, so this is easy to unit-test (see test/locations.test.js).
import { locationDetails } from '../data/locationDetails.js';

const WALK_METERS_PER_MIN = 80; // ~3 mph

const round1 = (n) => Math.round(n * 10) / 10;

/** Great-circle distance in meters. */
export function haversineMeters(a, b) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function busynessLevel(value) {
  if (value <= 0) return 'closed';
  if (value < 35) return 'low';
  if (value < 65) return 'moderate';
  return 'high';
}

/** Current hour in campus time (America/Chicago), 0–23. */
export function campusHour(date = new Date()) {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(date);
  return Number(hour) % 24;
}

/**
 * Converts a DB location row (+ optional aggregated stats) to the API shape.
 * Community averages replace the seeded baseline once a spot has reviews.
 */
export function toApiLocation(row, stats) {
  const count = stats?.review_count ?? 0;
  const pick = (avg, base) => (count > 0 && avg != null ? round1(avg) : base);
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    hours: row.hours,
    archived: false,
    ...locationDetails[row.id],
    imageUrl: row.image_url ?? null,
    seatingTypes: row.seating_types ?? [],
    sceneryTags: row.scenery_tags ?? [],
    busyTimes: row.busy_times ?? [],
    reviewCount: count,
    rating: count > 0 ? round1(stats.avg_rating) : null,
    noise: pick(stats?.avg_noise, row.noise),
    outlets: pick(stats?.avg_outlets, row.outlets),
    wifi: pick(stats?.avg_wifi, row.wifi),
    seating: pick(stats?.avg_seating, row.seating),
  };
}

/** Adds per-request computed fields: busyness right now and walking distance. */
export function withContext(location, { hour, origin }) {
  const busyNow = location.busyTimes[hour] ?? 0;
  const out = { ...location, busyNow, busyLevel: busynessLevel(busyNow) };
  if (origin) {
    const meters = haversineMeters(origin, location);
    out.distanceMeters = Math.round(meters);
    out.walkMinutes = Math.max(1, Math.round(meters / WALK_METERS_PER_MIN));
  }
  return out;
}

const BUSY_MAX = { low: 35, moderate: 65 };

/**
 * Filters and sorts locations.
 * @param {object[]} locations   API-shaped locations (after withContext)
 * @param {object}   f           validated filters (see validation.js)
 */
export function filterAndSort(locations, f) {
  const q = f.q?.trim().toLowerCase();
  const result = locations.filter((l) => {
    if (l.archived) return false;
    if (q) {
      const haystack = [l.name, l.description, l.address, l.category, ...l.seatingTypes, ...l.sceneryTags]
        .join(' ')
        .toLowerCase();
      if (!q.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    if (f.category?.length && !f.category.includes(l.category)) return false;
    if (f.noiseMax != null && l.noise > f.noiseMax) return false;
    if (f.outletsMin != null && l.outlets < f.outletsMin) return false;
    if (f.wifiMin != null && l.wifi < f.wifiMin) return false;
    if (f.ratingMin != null && (l.rating ?? 0) < f.ratingMin) return false;
    if (f.seating?.length && !f.seating.every((s) => l.seatingTypes.includes(s))) return false;
    if (f.scenery?.length && !f.scenery.every((s) => l.sceneryTags.includes(s))) return false;
    if (f.busyMax && (l.busyNow === 0 || l.busyNow >= BUSY_MAX[f.busyMax])) return false;
    if (f.maxWalkMin != null && l.walkMinutes != null && l.walkMinutes > f.maxWalkMin) return false;
    return true;
  });

  const byName = (a, b) => a.name.localeCompare(b.name);
  const sorters = {
    name: byName,
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount || byName(a, b),
    distance: (a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity) || byName(a, b),
    quiet: (a, b) => a.noise - b.noise || byName(a, b),
    'least-busy': (a, b) => openFirst(a, b) || a.busyNow - b.busyNow || byName(a, b),
    recommended: (a, b) => recommendScore(b) - recommendScore(a) || byName(a, b),
  };
  return result.sort(sorters[f.sort ?? 'recommended']);
}

const openFirst = (a, b) => (a.busyNow === 0) - (b.busyNow === 0);

/** Simple blended score: good rating, open, not packed, and close by. */
function recommendScore(l) {
  const rating = l.rating ?? 3.5; // unrated spots get a neutral prior
  const openBonus = l.busyNow > 0 ? 1 : 0;
  const crowdPenalty = l.busyNow / 100;
  const distancePenalty = l.walkMinutes != null ? Math.min(l.walkMinutes, 30) / 30 : 0;
  return rating + openBonus - crowdPenalty - distancePenalty;
}
