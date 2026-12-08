import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';

const STORAGE_KEY = 'illinois-spaces-favorites';

function parseFavorites(value: string | null): Set<string> {
  try {
    const ids: unknown = JSON.parse(value ?? '[]');
    return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && id.length > 0) : []);
  } catch {
    return new Set();
  }
}

function readFavorites() {
  try { return parseFavorites(localStorage.getItem(STORAGE_KEY)); }
  catch { return new Set<string>(); }
}

/** Personal bookmarks for this browser, independent of shared reviews and filters. */
export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState(readFavorites);
  const toast = useToast();

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setFavoriteIds(readFavorites());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    try {
      // Read before writing so another tab's saved spots aren't overwritten.
      const next = parseFavorites(localStorage.getItem(STORAGE_KEY));
      const removing = next.has(id);
      if (removing) next.delete(id); else next.add(id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
      setFavoriteIds(next);
      toast(removing ? 'Removed from favorites.' : 'Saved to favorites.');
    } catch {
      toast('Your browser couldn’t save favorites. Allow site storage and try again.', 'error');
    }
  }, [toast]);

  return { favoriteIds, toggleFavorite };
}
