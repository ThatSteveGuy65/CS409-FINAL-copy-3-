import { Link, useLocation } from 'react-router-dom';
import { CATEGORY_EMOJI, CATEGORY_LABELS, formatDistance, scaleWord } from '../lib/labels';
import type { StudySpot } from '../types';
import { BusyBadge, buttonStyles, Notice, Spinner, Stars } from './ui';

interface Props {
  spots: StudySpot[];
  favoriteIds: Set<string>;
  total: number;
  loading: boolean;
  error: string | null;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  onClear: () => void;
  onRetry: () => void;
}

export function SpotList({ spots, favoriteIds, total, loading, error, hoveredId, onHover, onClear, onRetry }: Props) {
  const { search } = useLocation();
  const favorites = spots.filter((s) => favoriteIds.has(s.id));
  const otherSpots = spots.filter((s) => !favoriteIds.has(s.id));

  const renderCards = (items: StudySpot[]) => (
        <ul className="space-y-3">
          {items.map((s) => (
            <li key={s.id}>
              <Link
                to={{ pathname: `/spots/${s.id}`, search }}
                onMouseEnter={() => onHover(s.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(s.id)}
                onBlur={() => onHover(null)}
                className={`block rounded-2xl border bg-surface p-4 shadow-sm transition hover:border-link hover:shadow ${
                  hoveredId === s.id ? 'border-link' : 'border-line'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-ink">{s.name}</h3>
                    <p className="text-sm text-muted">
                      <span aria-hidden>{CATEGORY_EMOJI[s.category]} </span>
                      {CATEGORY_LABELS[s.category]}
                    </p>
                  </div>
                  <BusyBadge level={s.busyLevel} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <Stars value={s.rating} />
                  {s.reviewCount > 0 && <span className="text-muted">({s.reviewCount})</span>}
                  {formatDistance(s.distanceMeters, s.walkMinutes) && (
                    <span className="text-muted">{formatDistance(s.distanceMeters, s.walkMinutes)}</span>
                  )}
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  {(['noise', 'outlets', 'wifi'] as const).map((a) => (
                    <div key={a} className="rounded-lg bg-subtle px-2 py-1.5">
                      <dt className="text-muted">{a === 'wifi' ? 'Wi-Fi' : a[0].toUpperCase() + a.slice(1)}</dt>
                      <dd className="font-semibold text-ink">{scaleWord(a, s[a])}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            </li>
          ))}
        </ul>
  );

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
      <p className="mb-3 text-sm text-muted" aria-live="polite">
        {loading ? 'Updating…' : `Showing ${spots.length} of ${total} spots`}
      </p>
      <section aria-labelledby="favorites-title" className="mb-6 border-b border-line pb-5">
        <h2 id="favorites-title" className="mb-1 flex items-center gap-2 text-lg font-bold text-ink">
          <span aria-hidden="true" className="text-link">★</span> Favorites
          <span className="text-sm font-normal text-muted">({favorites.length})</span>
        </h2>
        <p className="mb-3 text-xs text-muted">Saved in this browser · Search and filters apply</p>
        {favorites.length ? renderCards(favorites) : (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
            {favoriteIds.size ? 'No saved spots match the current results. Clear your filters to see more locations.' : 'Open a building and press the star beside its name to save it here.'}
          </p>
        )}
      </section>
      {spots.length === 0 ? (
        <Notice>
          <p className="font-semibold">No spots match those filters.</p>
          <p className="mt-1">Try removing a filter or two.</p>
          <button type="button" className={`${buttonStyles.secondary} mt-3`} onClick={onClear}>
            Clear all filters
          </button>
        </Notice>
      ) : (
        <section aria-labelledby="other-spots-title">
          <h2 id="other-spots-title" className="mb-3 text-lg font-bold text-ink">{favorites.length ? 'Other locations' : 'All locations'}</h2>
          {otherSpots.length ? renderCards(otherSpots) : <p className="text-sm text-muted">All matching spots are in your favorites.</p>}
        </section>
      )}
    </section>
  );
}
