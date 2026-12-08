import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campusClock, hoursForDate, mergeIntervals, scheduleForLocation, scheduleQuerySchema, createScheduleStore } from '../src/services/schedules.js';

const now = new Date('2026-12-08T18:00:00Z');
const weekly = { updatedAt: now.toISOString(), periods: [{ first: '2026-11-30', last: '2026-12-17', week: [[], [[420, 1380]], [[420, 1380]], [[420, 1380]], [[420, 1380]], [[420, 1260]], []] }] };
const meeting = (start, end, title = 'CS 100') => ({ start, end, title, days: 'TR', first: '2026-08-24', last: '2026-12-09' });
function sample() {
  return {
    version: 1, generatedAt: now.toISOString(),
    classes: { updatedAt: now.toISOString(), calendar: { first: '2026-08-24', last: '2026-12-09', excludedDates: ['2026-11-26'] } },
    locations: { cif: { hours: weekly, rooms: [{ number: '101', unresolved: false, meetings: [meeting(600, 660), meeting(630, 690), meeting(900, 960)] }] } },
  };
}
const evaluate = (snapshot, time, date = '2026-12-08') => scheduleForLocation(snapshot, 'cif', { date, time }, now);

test('campus clock handles midnight and daylight saving independently of server time zone', () => {
  assert.deepEqual(campusClock(new Date('2026-12-09T05:30:00Z')), { date: '2026-12-08', time: '23:30' });
  assert.equal(campusClock(new Date('2026-07-01T17:00:00Z')).time, '12:00');
  assert.equal(campusClock(new Date('2026-12-01T18:00:00Z')).time, '12:00');
});

test('query rejects impossible dates, invalid minutes, and arrays', () => {
  for (const query of [{ date: '2026-02-30' }, { time: '24:00' }, { time: '12:60' }, { date: ['2026-12-08'] }]) {
    assert.equal(scheduleQuerySchema.safeParse(query).success, false);
  }
  assert.equal(scheduleQuerySchema.safeParse({ date: '2028-02-29', time: '00:00' }).success, true);
});

test('overlapping and adjacent classes form one occupied interval', () => {
  assert.deepEqual(mergeIntervals([[630, 690], [600, 660], [690, 700]]), [[600, 700]]);
  const room = evaluate(sample(), '10:45').classrooms.rooms[0];
  assert.equal(room.status, 'class');
  assert.equal(room.until, 690);
  assert.deepEqual(room.gaps, [[420, 600], [690, 900], [960, 1380]]);
});

test('end of class is free; start of class and building closing are exclusive boundaries', () => {
  assert.equal(evaluate(sample(), '10:00').classrooms.rooms[0].status, 'class');
  assert.equal(evaluate(sample(), '11:30').classrooms.rooms[0].freeMinutes, 210);
  assert.equal(evaluate(sample(), '23:00').classrooms.rooms[0].status, 'closed');
  assert.equal(evaluate(sample(), '06:59').hours.status, 'closed');
});

test('partial-term classes and other weekdays do not block the selected date', () => {
  const data = sample();
  data.locations.cif.rooms[0].meetings = [{ ...meeting(600, 660), last: '2026-10-16' }, { ...meeting(700, 800), days: 'MWF' }];
  const room = evaluate(data, '10:30').classrooms.rooms[0];
  assert.deepEqual(room.meetings, []);
  assert.equal(room.status, 'gap');
});

test('breaks, exams, unconfigured terms and stale imports never claim a free classroom', () => {
  for (const date of ['2026-11-26', '2026-12-10', '2026-12-11', '2027-01-01']) {
    const result = evaluate(sample(), '12:00', date);
    assert.equal(result.classrooms.status, 'outside-term');
    assert.deepEqual(result.classrooms.rooms[0].gaps, []);
  }
  const data = sample();
  data.classes.calendar = null;
  assert.equal(evaluate(data, '12:00').classrooms.rooms[0].status, 'unknown');
  data.classes.updatedAt = '2026-11-01T00:00:00Z';
  assert.equal(evaluate(data, '12:00').classrooms.status, 'stale');
});

test('unresolved meetings and unknown building hours suppress gaps', () => {
  const data = sample();
  data.locations.cif.rooms[0].unresolved = true;
  assert.equal(evaluate(data, '12:00').classrooms.rooms[0].status, 'unknown');
  data.locations.cif.rooms[0].unresolved = false;
  delete data.locations.cif.hours;
  assert.equal(evaluate(data, '12:00').hours.status, 'unknown');
  assert.deepEqual(evaluate(data, '12:00').classrooms.rooms[0].gaps, []);
});

test('dated library hours carry overnight and distinguish closed from missing', () => {
  const h = { updatedAt: now.toISOString(), dates: { '2026-12-07': [[510, 1560]], '2026-12-08': [[510, 1560]], '2026-12-09': [] } };
  assert.deepEqual(hoursForDate(h, '2026-12-08', now), [[0, 120], [510, 1560]]);
  assert.deepEqual(hoursForDate(h, '2026-12-09', now), [[0, 120]]);
  assert.equal(hoursForDate(h, '2026-12-10', now), null);
  assert.equal(hoursForDate(h, '2026-12-08', new Date('2026-12-12T18:00:00Z')), null);
});

test('24-hour openings merge across dates without inventing tomorrow class gaps', () => {
  const data = sample();
  data.locations.cif.hours = { updatedAt: now.toISOString(), dates: { '2026-12-08': [[0, 1440]], '2026-12-09': [[0, 1440]] } };
  assert.deepEqual(hoursForDate(data.locations.cif.hours, '2026-12-08', now), [[0, 2880]]);
  assert.equal(evaluate(data, '23:00').classrooms.rooms[0].until, 1440);
});

test('unknown locations and absent snapshots return explicit unavailable states', () => {
  const result = scheduleForLocation(null, 'missing', {}, now);
  assert.equal(result.hours.status, 'unknown');
  assert.equal(result.classrooms.status, 'unavailable');
  assert.deepEqual(result.classrooms.rooms, []);
});

test('missing remote table falls back to bundled data without breaking other features', async () => {
  const store = createScheduleStore({ from: () => ({ select: () => ({ eq: () => ({ abortSignal: () => ({ maybeSingle: async () => ({ error: { code: 'PGRST205' } }) }) }) }) }) });
  const data = await store();
  assert.equal(data.version, 1);
  assert.ok(data.locations.cif.rooms.length > 0);
});
