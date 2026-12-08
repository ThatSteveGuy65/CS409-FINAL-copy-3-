import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, type Origin } from '../lib/api';
import { CATEGORY_EMOJI, CATEGORY_LABELS, formatDistance, humanize } from '../lib/labels';
import type { Review, ReviewInput, StudySpot } from '../types';
import { BusyChart } from './BusyChart';
import { ReviewForm } from './ReviewForm';
import { ReviewItem } from './ReviewItem';
import { SpotSchedule } from './SpotSchedule';
import { BusyBadge, buttonStyles, Meter, Notice, Spinner, Stars, Tag } from './ui';

interface Props {
  id: string;
  origin: Origin | null;
  onBack: () => void;
  /** Called after a review changes so the list/map can refresh averages. */
  onChanged: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export function SpotDetail({ id, origin, onBack, onChanged, isFavorite, onToggleFavorite }: Props) {
  const { user, enabled } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [spot, setSpot] = useState<StudySpot | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([api.getSpot(id, origin), api.listReviews(id)]);
      setSpot(s);
      setReviews(r);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, origin]);

  useEffect(() => {
    setSpot(null);
    setWriting(false);
    load();
  }, [load]);

  if (error)
    return (
      <div className="space-y-3 p-4">
        <BackButton onBack={onBack} />
        <Notice tone="error">{error}</Notice>
      </div>
    );
  if (!spot) return <Spinner label="Loading spot" />;

  const mine = user ? reviews.find((r) => r.userId === user.id) : undefined;
  const others = reviews.filter((r) => r !== mine);
  const after = async (msg: string) => {
    toast(msg);
    await load();
    onChanged();
  };

  const create = async (input: ReviewInput) => {
    await api.createReview(spot.id, input);
    setWriting(false);
    await after('Thanks! Your review is posted.');
  };
  const update = async (reviewId: string, input: ReviewInput) => {
    await api.updateReview(reviewId, input);
    await after('Review updated.');
  };
  const remove = async (reviewId: string) => {
    try {
      await api.deleteReview(reviewId);
      await after('Review deleted.');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const distance = formatDistance(spot.distanceMeters, spot.walkMinutes);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}&travelmode=walking`;

  return (
    <article className="space-y-6 p-4 pb-24 md:pb-6">
      <BackButton onBack={onBack} />

      <header className="space-y-2">
        <p className="text-sm text-muted">
          <span aria-hidden>{CATEGORY_EMOJI[spot.category]} </span>
          {CATEGORY_LABELS[spot.category]}
        </p>
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-2xl font-bold text-ink">{spot.name}</h2>
          {(!spot.archived || isFavorite) && <button
            type="button"
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={`${isFavorite ? 'Remove' : 'Save'} ${spot.name} ${isFavorite ? 'from' : 'to'} favorites`}
            title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            className={`flex min-h-11 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link ${isFavorite ? 'border-link bg-selected text-selected-ink' : 'border-line bg-surface text-link hover:border-link hover:bg-subtle'}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <path d="m12 3 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.34l-5.63 2.96 1.08-6.27L2.9 9.6l6.3-.9L12 3Z" />
            </svg>
            {isFavorite ? 'Saved' : 'Save'}
          </button>}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars value={spot.rating} size="lg" />
          <span className="text-sm text-muted">
            {spot.reviewCount} review{spot.reviewCount === 1 ? '' : 's'}
          </span>
          {!spot.archived && <BusyBadge level={spot.busyLevel} />}
        </div>
        {distance && <p className="text-sm text-muted">{distance}</p>}
      </header>

      {spot.archived ? (
        <Notice>This location is closed. Existing reviews are kept for reference. <Link to="/spots/orange-room" className="font-semibold underline">Explore the Orange Room</Link>.</Notice>
      ) : <p className="text-ink">{spot.description}</p>}

      <dl className="grid gap-3 rounded-2xl border border-line bg-surface p-4 text-sm shadow-sm">
        <div>
          <dt className="font-semibold text-ink">Address</dt>
          <dd className="text-muted">
            {spot.address}{' '}
            {!spot.archived && <a href={directions} target="_blank" rel="noreferrer" className="font-semibold text-link underline">
              Directions<span className="sr-only"> (opens in a new tab)</span>
            </a>}
          </dd>
        </div>
      </dl>

      {!spot.archived && <SpotSchedule key={spot.id} id={spot.id} />}

      {spot.sourceUrl && (
        <section aria-label="Plan your visit" className="space-y-2 rounded-2xl border border-line bg-surface p-4 text-sm shadow-sm">
          <h3 className="font-semibold text-ink">Plan your visit</h3>
          <p className="text-muted">{spot.accessNotes}</p>
          <a href={spot.sourceUrl} target="_blank" rel="noreferrer" className="inline-block font-semibold text-link underline">
            Official information and hours<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="text-xs text-muted">Source checked {spot.checkedAt}. Map pins and walking times are approximate.</p>
        </section>
      )}

      {!spot.archived && <section aria-labelledby="study-conditions" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <h3 id="study-conditions" className="font-semibold text-ink">
          Study conditions
          <span className="ml-2 text-xs font-normal text-muted">
            {spot.reviewCount > 0 ? `from ${spot.reviewCount} student review${spot.reviewCount === 1 ? '' : 's'}` : 'estimated'}
          </span>
        </h3>
        <Meter attr="noise" value={spot.noise} />
        <Meter attr="outlets" value={spot.outlets} />
        <Meter attr="wifi" value={spot.wifi} />
        <Meter attr="seating" value={spot.seating} />
      </section>}

      {!spot.archived && <section aria-labelledby="busy-times" className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <h3 id="busy-times" className="mb-3 font-semibold text-ink">
          Usually busy
          <span className="ml-2 text-xs font-normal text-muted">typical day · sample data</span>
        </h3>
        <BusyChart values={spot.busyTimes} currentHour={Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23' }).format(new Date())) % 24} />
      </section>}

      <section aria-label="Seating and vibe" className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {spot.seatingTypes.map((t) => (
            <Tag key={t}>🪑 {humanize(t)}</Tag>
          ))}
          {spot.sceneryTags.map((t) => (
            <Tag key={t}>✨ {humanize(t)}</Tag>
          ))}
        </div>
      </section>

      <section aria-labelledby="reviews" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 id="reviews" className="text-lg font-bold text-ink">
            Reviews
          </h3>
          {!spot.archived && user && !mine && !writing && (
            <button type="button" className={buttonStyles.primary} onClick={() => setWriting(true)}>
              Write a review
            </button>
          )}
        </div>

        {!spot.archived && !user && enabled && (
          <Notice>
            <Link to="/login" state={{ from: location }} className="font-semibold text-link underline">
              Log in
            </Link>{' '}
            or{' '}
            <Link to="/signup" state={{ from: location }} className="font-semibold text-link underline">
              create an account
            </Link>{' '}
            to rate this spot.
          </Notice>
        )}

        {!spot.archived && writing && <ReviewForm submitLabel="Post review" onSubmit={create} onCancel={() => setWriting(false)} />}

        {mine && (
          <ReviewItem
            review={mine}
            isMine
            onSave={(input) => update(mine.id, input)}
            onDelete={() => remove(mine.id)}
          />
        )}

        {others.length === 0 && !mine ? (
          <p className="text-sm text-muted">{spot.archived ? 'No past reviews for this location.' : 'No reviews yet. Be the first to share what studying here is like!'}</p>
        ) : (
          others.map((r) => <ReviewItem key={r.id} review={r} />)
        )}
      </section>
    </article>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} className={buttonStyles.ghost}>
      <span aria-hidden>←</span> All spots
    </button>
  );
}
