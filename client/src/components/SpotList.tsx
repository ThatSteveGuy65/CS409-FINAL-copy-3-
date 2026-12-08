import { Link, useLocation } from 'react-router-dom';
import { CATEGORY_EMOJI, CATEGORY_LABELS, formatDistance, scaleWord } from '../lib/labels';
import type { StudySpot } from '../types';
import { BusyBadge, buttonStyles, Notice, Spinner, Stars } from './ui';

interface Props {
  spots: StudySpot[];
  total: number;
  loading: boolean;
  error: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onClear: () => void;
  onRetry: () => void;
}

export function SpotList({ spots, total, loading, error, hoveredId, onHover, onClear, onRetry }: Props) {
  const { search } = useLocation();

  if (error)
    return (
      <div className="p-4">
        <Notice tone="error">
          <p className="font-semibold">Couldn’t load study spots.</p>
          <p className="mt-1">{error}</p>
          <button type="button" className={`${buttonStyles.secondary} mt-3`} onClick={onRetry}>
            Try again
          </button>
        </Notice>
      </div>
    );
  if (loading && spots.length === 0) return <Spinner label="Finding study spots" />;

  return (
    <section aria-label="Results" className="p-4">
      <p className="mb-3 text-sm text-blue-100" aria-live="polite">
        {loading ? 'Updating…' : `Showing ${spots.length} of ${total} spots`}
      </p>
      {spots.length === 0 ? (
        <Notice>
          <p className="font-semibold">No spots match those filters.</p>
          <p className="mt-1">Try removing a filter or two.</p>
          <button type="button" className={`${buttonStyles.secondary} mt-3`} onClick={onClear}>
            Clear all filters
          </button>
        </Notice>
      ) : (
        <ul className="space-y-3">
          {spots.map((s) => (
            <li key={s.id}>
              <Link
                to={{ pathname: `/spots/${s.id}`, search }}
                onMouseEnter={() => onHover(s.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(s.id)}
                onBlur={() => onHover(null)}
                className={`block rounded-2xl border bg-blue-900 p-4 shadow-sm transition hover:border-sky-300 hover:shadow ${
                  hoveredId === s.id ? 'border-sky-300' : 'border-blue-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-white">{s.name}</h3>
                    <p className="text-sm text-blue-200">
                      <span aria-hidden>{CATEGORY_EMOJI[s.category]} </span>
                      {CATEGORY_LABELS[s.category]}
                    </p>
                  </div>
                  <BusyBadge level={s.busyLevel} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <Stars value={s.rating} light />
                  {s.reviewCount > 0 && <span className="text-blue-200">({s.reviewCount})</span>}
                  {formatDistance(s.distanceMeters, s.walkMinutes) && (
                    <span className="text-blue-200">{formatDistance(s.distanceMeters, s.walkMinutes)}</span>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  {(['noise', 'outlets', 'wifi'] as const).map((a) => (
                    <div key={a} className="rounded-lg bg-white/10 px-2 py-1.5">
                      <dt className="text-blue-200">{a === 'wifi' ? 'Wi-Fi' : a[0].toUpperCase() + a.slice(1)}</dt>
                      <dd className="font-semibold text-white">{scaleWord(a, s[a])}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
