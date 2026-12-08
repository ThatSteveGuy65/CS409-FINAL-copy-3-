import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { SpotSchedule as Schedule, TimeInterval } from '../types';
import { buttonStyles, Notice, Spinner } from './ui';

function campusNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function displayTime(minutes: number) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}${minutes >= 1440 ? ' next day' : ''}`;
}

function displayHours(intervals: TimeInterval[] | null) {
  if (intervals === null) return 'Hours unconfirmed';
  if (!intervals.length) return 'Closed';
  if (intervals.some(([start, end]) => start === 0 && end >= 1440)) return 'Open 24 hours';
  return intervals.map(([start, end]) => `${displayTime(start)} – ${displayTime(end)}`).join(' · ');
}

function dayLabel(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
}

const inputClass = 'min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink';

export function SpotSchedule({ id }: { id: string }) {
  const [when, setWhen] = useState(campusNow);
  const [live, setLive] = useState(true);
  const [data, setData] = useState<Schedule | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [roomQuery, setRoomQuery] = useState('');
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [expandedRooms, setExpandedRooms] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setWhen(campusNow()), 60_000);
    return () => window.clearInterval(timer);
  }, [live]);

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError(null);
    api.getSchedule(id, when.date, when.time, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setData(result); })
      .catch((e: Error) => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [id, when.date, when.time, retry]);

  const rooms = data?.classrooms.rooms.filter((r) => r.number.toLowerCase().includes(roomQuery.toLowerCase()) && (!onlyGaps || (r.freeMinutes ?? 0) >= 30)) ?? [];
  const status = data?.hours.status;

  return (
    <section aria-labelledby="schedule-title" className="space-y-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="schedule-title" className="font-semibold text-ink">Hours & classroom schedules</h3>
        {data && <span className="rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold text-ink">
          {status === 'open' ? (live ? 'Open now' : 'Open at selected time') : status === 'closed' ? (live ? 'Closed now' : 'Closed at selected time') : status === 'outdoor' ? 'Outdoor space' : 'Hours unconfirmed'}
        </span>}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-muted">
          Date
          <input aria-label="Schedule date" type="date" className={inputClass} value={when.date} onChange={(e) => {
            if (e.target.value) { setLive(false); setWhen({ ...when, date: e.target.value }); }
          }} />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-muted">
          Time
          <input aria-label="Schedule time" type="time" className={inputClass} value={when.time} onChange={(e) => {
            if (e.target.value) { setLive(false); setWhen({ ...when, time: e.target.value }); }
          }} />
        </label>
        <button type="button" className={buttonStyles.secondary} onClick={() => { setLive(true); setWhen(campusNow()); setRetry((n) => n + 1); }}>Now</button>
      </div>
      <p className="text-xs text-muted">All times are campus time (America/Chicago).</p>

      {error ? <Notice tone="error"><p>Schedules couldn’t load. You can still browse this spot and its reviews.</p><button type="button" className={`${buttonStyles.secondary} mt-2`} onClick={() => setRetry((n) => n + 1)}>Retry schedules</button></Notice> : !data ? <Spinner label="Loading hours and schedules" /> : <>
        <div aria-live="polite" className="space-y-2 border-t border-line pt-3">
          <p className="font-semibold text-ink">{dayLabel(data.date)}: {status === 'outdoor' ? 'Outdoor access varies' : displayHours(data.hours.intervals)}</p>
          {data.hours.note && <p className="text-sm text-muted">{data.hours.note}</p>}
          {data.hours.sourceUrl && <a href={data.hours.sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-link underline">Official hours<span className="sr-only"> (opens in a new tab)</span></a>}
          {status !== 'outdoor' && <details className="text-sm">
            <summary className="cursor-pointer py-1 font-medium text-link">Next 7 days</summary>
            <dl className="mt-2 space-y-2">
              {data.hours.week.map((day) => <div key={day.date} className="flex flex-wrap justify-between gap-1 border-b border-line pb-2"><dt className="text-muted">{dayLabel(day.date)}</dt><dd className="text-ink">{displayHours(day.intervals)}</dd></div>)}
            </dl>
          </details>}
        </div>
        <div className="space-y-3 border-t border-line pt-3">
          <h4 className="font-semibold text-ink">Classrooms {data.classrooms.rooms.length > 0 && <span className="font-normal text-muted">({data.classrooms.rooms.length})</span>}</h4>
          <p className="text-xs leading-relaxed text-muted">{data.classrooms.note}</p>
          {data.classrooms.status === 'unavailable' ? <p className="text-sm text-muted">No classroom schedules are imported for this spot.</p> : <>
            {data.classrooms.status !== 'ready' && <Notice>{data.classrooms.status === 'stale' ? 'Class schedules need refreshing. Gaps are hidden until the data is updated.' : 'This date is outside the imported teaching calendar or falls during a break. Exam and break availability is unconfirmed.'}</Notice>}
            <div className="flex flex-wrap items-center gap-3">
              <input aria-label="Find a classroom" placeholder="Find room number…" className={`${inputClass} w-full`} value={roomQuery} onChange={(e) => setRoomQuery(e.target.value)} />
              <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" checked={onlyGaps} onChange={(e) => setOnlyGaps(e.target.checked)} />Show gaps of 30+ minutes at this time</label>
            </div>
            <p className="text-xs text-muted" aria-live="polite">Showing {rooms.length} of {data.classrooms.rooms.length} rooms</p>
            <div className="max-h-96 space-y-2 overflow-y-auto pr-2 [scrollbar-gutter:stable]">
              {rooms.map((room) => <details key={room.number} open={expandedRooms.has(room.number)} onToggle={(event) => {
                const open = event.currentTarget.open;
                setExpandedRooms((previous) => {
                  if (previous.has(room.number) === open) return previous;
                  const next = new Set(previous);
                  if (open) next.add(room.number); else next.delete(room.number);
                  return next;
                });
              }} className="rounded-xl border border-line bg-subtle p-3">
                <summary className="cursor-pointer text-sm text-ink">
                  <span className="font-semibold">Room {room.number}</span>
                  <span className="mt-1 block pl-4 text-xs text-muted">{room.status === 'gap' ? `No scheduled class until ${displayTime(room.until!)} · ${room.freeMinutes} min` : room.status === 'class' ? `Class scheduled until ${displayTime(room.until!)}` : room.status === 'closed' ? 'Building closed at this time' : 'Schedule gap unconfirmed'}</span>
                </summary>
                <div className="mt-3 space-y-3 text-xs text-muted">
                  {room.unresolved && <p>Some meeting times for this room are unresolved.</p>}
                  <div><p className="mb-1 font-semibold text-ink">Classes on {dayLabel(data.date)}</p>
                    {room.meetings.length ? <ul className="space-y-1">{room.meetings.map((m, i) => <li key={`${m.title}-${i}`}>{displayTime(m.start)} – {displayTime(m.end)} · {m.title}</li>)}</ul> : <p>{data.classrooms.status === 'ready' ? 'No timed classes listed for this date.' : 'Schedule unavailable for this date.'}</p>}
                  </div>
                  {room.gaps.length > 0 && <div><p className="mb-1 font-semibold text-ink">Gaps during building hours</p><ul className="space-y-1">{room.gaps.map(([start, end]) => <li key={start}>{displayTime(start)} – {displayTime(end)}</li>)}</ul></div>}
                </div>
              </details>)}
              {!rooms.length && <p className="py-3 text-sm text-muted">No rooms match. Try another time or clear the room filter.</p>}
            </div>
            <p className="text-xs text-muted">{data.classrooms.term} · Imported {data.classrooms.updatedAt?.slice(0, 10)}{data.classrooms.sourceUrl && <> · <a href={data.classrooms.sourceUrl} target="_blank" rel="noreferrer" className="text-link underline">Course Explorer</a></>}</p>
          </>}
        </div>
      </>}
    </section>
  );
}
