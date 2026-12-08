import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedLocations } from '../src/data/locations.js';
import { busynessLevel, filterAndSort, haversineMeters, toApiLocation, withContext } from '../src/services/locations.js';
import { locationQuerySchema } from '../src/validation.js';

const all = (hour = 14, origin = null) =>
  seedLocations.map((l) => withContext(toApiLocation(l), { hour, origin }));

test('seed data is well-formed', () => {
  assert.ok(seedLocations.length >= 10, 'at least the original prototype scope');
  const ids = new Set();
  for (const l of seedLocations) {
    assert.ok(!ids.has(l.id), `duplicate id ${l.id}`);
    ids.add(l.id);
    assert.equal(l.busy_times.length, 24, l.id);
    assert.ok(l.busy_times.every((v) => Number.isInteger(v) && v >= 0 && v <= 100));
    assert.ok(l.lat > 40.08 && l.lat < 40.13 && l.lng > -88.25 && l.lng < -88.20, `${l.id} must be on campus`);
    for (const k of ['noise', 'outlets', 'wifi', 'seating']) assert.ok(l[k] >= 1 && l[k] <= 5, `${l.id}.${k}`);
  }
});

test('closed UGL is excluded from search but retains its ID and review aggregates', () => {
  const row = seedLocations.find((l) => l.id === 'undergrad-library');
  const spot = toApiLocation(row, { review_count: 1, avg_rating: 4 });
  assert.equal(spot.archived, true);
  assert.equal(spot.reviewCount, 1);
  assert.equal(spot.rating, 4);
  assert.ok(spot.sourceUrl.startsWith('https://www.library.illinois.edu/'));
  assert.ok(!filterAndSort(all(), {}).some((l) => l.id === row.id));
  assert.deepEqual(filterAndSort(all(), { q: 'Undergraduate Library' }), []);
});

test('new study locations have official visit information and can be searched', () => {
  for (const id of ['orange-room', 'siebel-center-design', 'music-performing-arts-library', 'ricker-library']) {
    const spot = all().find((l) => l.id === id);
    assert.ok(spot && !spot.archived, id);
    assert.ok(new URL(spot.sourceUrl).hostname.endsWith('.illinois.edu'));
    assert.ok(spot.accessNotes.length > 20);
    assert.ok(filterAndSort(all(), { q: spot.name }).some((l) => l.id === id));
  }
});

test('haversine distance is roughly right', () => {
  // ~1.1 km between the Main Library and Grainger
  const d = haversineMeters({ lat: 40.1047, lng: -88.229 }, { lat: 40.1125, lng: -88.2269 });
  assert.ok(d > 800 && d < 1000, `got ${d}`);
});

test('busyness levels', () => {
  assert.equal(busynessLevel(0), 'closed');
  assert.equal(busynessLevel(20), 'low');
  assert.equal(busynessLevel(50), 'moderate');
  assert.equal(busynessLevel(90), 'high');
});

test('community averages replace the baseline once there are reviews', () => {
  const base = seedLocations[0];
  assert.equal(toApiLocation(base).noise, base.noise);
  assert.equal(toApiLocation(base).rating, null);
  const withStats = toApiLocation(base, {
    review_count: 2, avg_rating: 4.5, avg_noise: 4.25, avg_outlets: 1, avg_wifi: 2, avg_seating: 3,
  });
  assert.equal(withStats.rating, 4.5);
  assert.equal(withStats.noise, 4.3);
  assert.equal(withStats.reviewCount, 2);
});

test('text search matches every word', () => {
  const r = filterAndSort(all(), { q: 'quiet historic' });
  assert.ok(r.length > 0);
  for (const l of r) assert.match(`${l.description} ${l.sceneryTags}`.toLowerCase(), /historic/);
});

test('attribute filters', () => {
  const r = filterAndSort(all(), { noiseMax: 2, outletsMin: 3 });
  assert.ok(r.length > 0);
  for (const l of r) assert.ok(l.noise <= 2 && l.outlets >= 3);
});

test('category, seating and scenery filters', () => {
  const r = filterAndSort(all(), { category: ['library'], seating: ['couches'], scenery: ['natural-light'] });
  for (const l of r) {
    assert.equal(l.category, 'library');
    assert.ok(l.seatingTypes.includes('couches') && l.sceneryTags.includes('natural-light'));
  }
});

test('busyMax=low hides closed and busy spots', () => {
  const r = filterAndSort(all(14), { busyMax: 'low' });
  for (const l of r) assert.ok(l.busyNow > 0 && l.busyNow < 35);
});

test('distance sort and walk filter', () => {
  const origin = { lat: 40.1092, lng: -88.2272 }; // Illini Union
  const r = filterAndSort(all(14, origin), { sort: 'distance', maxWalkMin: 10 });
  assert.equal(r[0].id, 'illini-union');
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].distanceMeters <= r[i].distanceMeters);
  for (const l of r) assert.ok(l.walkMinutes <= 10);
});

test('query schema parses comma lists and rejects bad input', () => {
  const ok = locationQuerySchema.parse({ category: 'library,cafe', noiseMax: '2', sort: 'quiet' });
  assert.deepEqual(ok.category, ['library', 'cafe']);
  assert.equal(ok.noiseMax, 2);
  assert.throws(() => locationQuerySchema.parse({ category: 'bowling' }));
  assert.throws(() => locationQuerySchema.parse({ noiseMax: '9' }));
  assert.throws(() => locationQuerySchema.parse({ lat: '40' }));
  assert.throws(() => locationQuerySchema.parse({ sort: 'distance' }));
});
