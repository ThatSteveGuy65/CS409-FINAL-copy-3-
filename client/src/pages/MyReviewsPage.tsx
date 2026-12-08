import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ReviewItem } from '../components/ReviewItem';
import { buttonStyles, Notice, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import type { Review } from '../types';

export function MyReviewsPage() {
  const { user, ready } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.myReviews().then(setReviews).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-blue-950">
    <main id="main" className="mx-auto max-w-2xl space-y-4 p-4 sm:py-8">
      <h1 className="text-2xl font-bold text-white">My reviews</h1>
      {error && <Notice tone="error">{error}</Notice>}
      {!reviews && !error && <Spinner label="Loading your reviews" />}
      {reviews?.length === 0 && (
        <Notice>
          <p>You haven’t reviewed any spots yet.</p>
          <Link to="/" className={`${buttonStyles.primary} mt-3`}>
            Explore study spots
          </Link>
        </Notice>
      )}
      {reviews?.map((r) => (
        <ReviewItem
          key={r.id}
          review={r}
          isMine
          title={
            <Link to={`/spots/${r.locationId}`} className="mb-2 block text-lg font-semibold text-sky-300 underline-offset-2 hover:underline">
              {r.locationName}
            </Link>
          }
          onSave={async (input) => {
            await api.updateReview(r.id, input);
            toast('Review updated.');
            load();
          }}
          onDelete={async () => {
            try {
              await api.deleteReview(r.id);
              toast('Review deleted.');
              load();
            } catch (e) {
              toast((e as Error).message, 'error');
            }
          }}
        />
      ))}
    </main>
    </div>
  );
}
