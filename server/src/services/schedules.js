import { readFile } from 'node:fs/promises';
import { z } from 'zod';

export const TIME_ZONE = 'America/Chicago';
const DAY_MS = 86400000;
const SNAPSHOT = new URL('../data/schedules.json', import.meta.url);

export function campusClock(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export const scheduleQuerySchema = z.object({
  date: z.string().regex(/^20\d{2}-\d{2}-\d{2}$/).refine((v) => {
    const d = new Date(`${v}T12:00:00Z`);
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, 'Choose a valid date.').optional(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
});

export function shiftDate(date, days) {
  return new Date(new Date(`${date}T12:00:00Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

const weekday = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();
const fresh = (stamp, now, days) => Number.isFinite(Date.parse(stamp)) && now.getTime() - Date.parse(stamp) <= days * DAY_MS;

export function mergeIntervals(intervals) {
  const merged = [];
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    const previous = merged.at(-1);
    if (previous && start <= previous[1]) previous[1] = Math.max(previous[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

function rawHours(hours, date) {
  if (hours?.dates && Object.hasOwn(hours.dates, date)) return hours.dates[date];
  const period = hours?.periods?.find((p) => p.first <= date && date <= p.last);
  return period ? period.week[weekday(date)] : null;
}

export function hoursForDate(hours, date, now = new Date()) {
  if (!hours || (hours.dates && !fresh(hours.updatedAt, now, 3))) return null;
  const today = rawHours(hours, date);
  if (today === null) return null;
  const yesterday = rawHours(hours, shiftDate(date, -1));
  // Tomorrow's 24-hour opening joins today's interval, but only when published.
  const tomorrow = rawHours(hours, shiftDate(date, 1)) ?? [];
  return mergeIntervals([
    ...(yesterday ?? []).filter(([, end]) => end > 1440).map(([, end]) => [0, end - 1440]),
    ...today,
    ...tomorrow.filter(([start]) => start === 0).map(([start, end]) => [start + 1440, end + 1440]),
  ]).filter(([start]) => start < 1440);
}

export function scheduleForLocation(snapshot, locationId, query = {}, now = new Date()) {
  const clock = campusClock(now);
  const date = query.date ?? clock.date;
  const time = query.time ?? clock.time;
  const [hour, minute] = time.split(':').map(Number);
  const at = hour * 60 + minute;
  const location = snapshot?.locations?.[locationId] ?? {};
  const h = location.hours;
  const intervals = hoursForDate(h, date, now);
  const current = intervals?.find(([start, end]) => start <= at && at < end);
  const hours = {
    status: h?.outdoor ? 'outdoor' : intervals === null ? 'unknown' : current ? 'open' : 'closed',
    intervals, until: current?.[1] ?? null,
    sourceUrl: h?.periods?.find((p) => p.first <= date && date <= p.last)?.sourceUrl ?? h?.sourceUrl,
    note: h?.note, updatedAt: h?.updatedAt,
    week: Array.from({ length: 7 }, (_, i) => {
      const day = shiftDate(date, i);
      return { date: day, intervals: hoursForDate(h, day, now) };
    }),
  };
  const classes = snapshot?.classes;
  const calendar = classes?.calendar;
  const covered = calendar && date >= calendar.first && date <= calendar.last && !calendar.excludedDates.includes(date);
  const isFresh = fresh(classes?.updatedAt, now, 14);
  const ready = covered && isFresh;
  const classStatus = !location.rooms?.length ? 'unavailable' : !isFresh ? 'stale' : !covered ? 'outside-term' : 'ready';
  const classrooms = {
    status: classStatus, updatedAt: classes?.updatedAt, sourceUrl: classes?.sourceUrl,
    term: classes ? `${classes.term} ${classes.year}` : null,
    note: 'Class schedules only. Events, exams, unofficial use and room-access restrictions are not included. A schedule gap does not guarantee an empty or unlocked room.',
    rooms: (location.rooms ?? []).map((room) => {
      const meetings = ready ? room.meetings.filter((m) => m.first <= date && date <= m.last && m.days.includes('UMTWRFS'[weekday(date)]))
        .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title)) : [];
      const occupied = mergeIntervals(meetings.map((m) => [m.start, m.end]));
      const gaps = [];
      if (ready && !room.unresolved && intervals) {
        for (const [open, close] of intervals) {
          // Course coverage is day-specific. Never infer tomorrow's free time.
          const limit = Math.min(close, 1440);
          let cursor = open;
          for (const [start, end] of occupied) {
            if (end <= cursor || start >= limit) continue;
            if (start > cursor) gaps.push([cursor, start]);
            cursor = Math.max(cursor, end);
          }
          if (cursor < limit) gaps.push([cursor, limit]);
        }
      }
      const gap = gaps.find(([start, end]) => start <= at && at < end);
      const activeClass = occupied.find(([start, end]) => start <= at && at < end);
      const status = !ready || room.unresolved ? 'unknown' : hours.status === 'closed' ? 'closed' : activeClass ? 'class' : gap ? 'gap' : 'unknown';
      return { number: room.number, status, until: status === 'gap' ? gap[1] : status === 'class' ? activeClass[1] : null,
        freeMinutes: status === 'gap' ? gap[1] - at : null, unresolved: room.unresolved, meetings, gaps };
    }).sort((a, b) => (b.freeMinutes ?? -1) - (a.freeMinutes ?? -1) || a.number.localeCompare(b.number, undefined, { numeric: true })),
  };
  return { date, time, timeZone: TIME_ZONE, hours, classrooms };
}

/** Reads only the additive schedule table. A missing table/outage falls back to the bundled snapshot. */
export function createScheduleStore(supabase) {
  let cache;
  let expires = 0;
  let pending;
  return async () => {
    if (cache && Date.now() < expires) return cache;
    if (pending) return pending;
    pending = (async () => {
      let bundled;
      try { bundled = JSON.parse(await readFile(SNAPSHOT, 'utf8')); }
      catch { bundled = { version: 1, locations: {} }; }
      let remote;
      if (supabase) {
        try {
          const { data, error } = await supabase.from('schedule_snapshots').select('payload').eq('id', 'campus').abortSignal(AbortSignal.timeout(3000)).maybeSingle();
          if (!error && data?.payload?.version === 1 && data.payload.locations &&
              Date.parse(data.payload.generatedAt) >= Date.parse(bundled.generatedAt ?? 0)) remote = data.payload;
        } catch { /* Schedule outages must not break spot details or reviews. */ }
      }
      cache = remote ?? bundled;
      expires = Date.now() + 5 * 60_000;
      return cache;
    })().finally(() => { pending = undefined; });
    return pending;
  };
}
