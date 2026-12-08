import { formatHour } from '../lib/labels';

/** Bar chart of typical busyness by hour (6am–1am), current hour highlighted. */
export function BusyChart({ values, currentHour }: { values: number[]; currentHour: number }) {
  const hours = [...Array.from({ length: 18 }, (_, i) => i + 6), 0];
  const now = values[currentHour] ?? 0;
  return (
    <figure>
      <figcaption className="sr-only">
        Sample busyness by hour in campus time. The sample at {formatHour(currentHour)} is {now}% of peak. This is not live occupancy or confirmed opening hours.
      </figcaption>
      <div className="flex h-24 items-end gap-[3px]" aria-hidden>
        {hours.map((h) => {
          const v = values[h] ?? 0;
          const isNow = h === currentHour;
          return (
            <div key={h} className="flex h-full flex-1 flex-col justify-end" title={`${formatHour(h)}: ${v}%`}>
              <div
                className={`rounded-t-sm ${isNow ? 'bg-illini-orange' : 'bg-illini-blue/25'}`}
                style={{ height: `${Math.max(v, 2)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-slate-500" aria-hidden>
        {[6, 9, 12, 15, 18, 21, 0].map((h) => (
          <span key={h}>{formatHour(h)}</span>
        ))}
      </div>
    </figure>
  );
}
