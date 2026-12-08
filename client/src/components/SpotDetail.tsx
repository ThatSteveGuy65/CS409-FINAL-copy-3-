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
import { BusyBadge, buttonStyles, Meter, Notice, Spinner, Stars, Tag } from './ui';

interface Props {
  id: string;
  origin: Origin | null;
  onBack: () => void;
  /** Called after a review changes so the list/map can refresh averages. */
  onChanged: () => void;
}

export function SpotDetail({ id, origin, onBack, onChanged }: Props) {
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
        <p className="text-sm text-slate-600">
          <span aria-hidden>{CATEGORY_EMOJI[spot.category]} </span>
          {CATEGORY_LABELS[spot.category]}
        </p>
        <h2 className="text-2xl font-bold text-illini-blue">{spot.name}</h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Stars value={spot.rating} size="lg" />
          <span className="text-sm text-slate-500">
            {spot.reviewCount} review{spot.reviewCount === 1 ? '' : 's'}
          </span>
          <BusyBadge level={spot.busyLevel} />
        </div>
        {distance && <p className="text-sm text-slate-600">{distance}</p>}
      </header>

      <p className="text-slate-700">{spot.description}</p>

      <dl className="grid gap-3 rounded-2xl bg-white p-4 text-sm shadow-sm sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-slate-800">Hours</dt>
          <dd className="text-slate-600">{spot.hours}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-800">Address</dt>
          <dd className="text-slate-600">
            {spot.address}{' '}
            <a href={directions} target="_blank" rel="noreferrer" className="font-semibold text-illini-blue underline">
              Directions<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </dd>
        </div>
      </dl>

      <section aria-labelledby="study-conditions" className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <h3 id="study-conditions" className="font-semibold text-slate-900">
          Study conditions
          <span className="ml-2 text-xs font-normal text-slate-500">
            {spot.reviewCount > 0 ? `from ${spot.reviewCount} student review${spot.reviewCount === 1 ? '' : 's'}` : 'estimated'}
          </span>
        </h3>
        <Meter attr="noise" value={spot.noise} />
        <Meter attr="outlets" value={spot.outlets} />
        <Meter attr="wifi" value={spot.wifi} />
        <Meter attr="seating" value={spot.seating} />
      </section>

      <section aria-labelledby="busy-times" className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 id="busy-times" className="mb-3 font-semibold text-slate-900">
          Usually busy
          <span className="ml-2 text-xs font-normal text-slate-500">typical day · sample data</span>
        </h3>
        <BusyChart values={spot.busyTimes} currentHour={new Date().getHours()} />
      </section>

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
          <h3 id="reviews" className="text-lg font-bold text-illini-blue">
            Reviews
          </h3>
          {user && !mine && !writing && (
            <button type="button" className={buttonStyles.primary} onClick={() => setWriting(true)}>
              Write a review
            </button>
          )}
        </div>

        {!user && enabled && (
          <Notice>
            <Link to="/login" state={{ from: location }} className="font-semibold text-illini-blue underline">
              Log in
            </Link>{' '}
            or{' '}
            <Link to="/signup" state={{ from: location }} className="font-semibold text-illini-blue underline">
              create an account
            </Link>{' '}
            to rate this spot.
          </Notice>
        )}

        {writing && <ReviewForm submitLabel="Post review" onSubmit={create} onCancel={() => setWriting(false)} />}

        {mine && (
          <ReviewItem
            review={mine}
            isMine
            onSave={(input) => update(mine.id, input)}
            onDelete={() => remove(mine.id)}
          />
        )}

        {others.length === 0 && !mine ? (
          <p className="text-sm text-slate-600">No reviews yet. Be the first to share what studying here is like!</p>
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
