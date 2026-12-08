import { useEffect, useState } from 'react';
import { api, type Origin } from '../lib/api';
import type { Filters, StudySpot } from '../types';

/** Fetches filtered spots; text search is debounced and stale responses are ignored. */
export function useSpots(filters: Filters, origin: Origin | null, refreshKey = 0) {
  const [spots, setSpots] = useState<StudySpot[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const key = JSON.stringify([filters, origin, refreshKey]);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    const t = setTimeout(
      () => {
        api
          .listSpots(filters, origin)
          .then((r) => {
            if (stale) return;
            setSpots(r.data);
            setTotal(r.meta.total);
            setError(null);
          })
          .catch((e: Error) => !stale && setError(e.message))
          .finally(() => !stale && setLoading(false));
      },
      filters.q ? 250 : 0,
    );
    return () => {
      stale = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { spots, total, loading, error };
}
