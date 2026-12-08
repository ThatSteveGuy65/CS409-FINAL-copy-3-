import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Category, Filters, SortKey } from '../types';

const list = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
const num = (v: string | null) => (v == null || v === '' || isNaN(Number(v)) ? undefined : Number(v));

export const EMPTY_FILTERS: Filters = { q: '', category: [], seating: [], scenery: [], sort: 'recommended' };

/** Filters live in the URL so they survive reloads, back/forward, and can be shared. */
export function useFilters() {
  const [params, setParams] = useSearchParams();

  const filters = useMemo<Filters>(
    () => ({
      q: params.get('q') ?? '',
      category: list(params.get('category')) as Category[],
      seating: list(params.get('seating')),
      scenery: list(params.get('scenery')),
      noiseMax: num(params.get('noiseMax')),
      outletsMin: num(params.get('outletsMin')),
      wifiMin: num(params.get('wifiMin')),
      ratingMin: num(params.get('ratingMin')),
      busyMax: (params.get('busyMax') as Filters['busyMax']) || undefined,
      maxWalkMin: num(params.get('maxWalkMin')),
      sort: (params.get('sort') as SortKey) || 'recommended',
    }),
    [params],
  );

  const setFilters = useCallback(
    (patch: Partial<Filters>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            const empty = v == null || v === '' || (Array.isArray(v) && v.length === 0) || (k === 'sort' && v === 'recommended');
            if (empty) next.delete(k);
            else next.set(k, Array.isArray(v) ? v.join(',') : String(v));
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const clearFilters = useCallback(() => setParams({}, { replace: true }), [setParams]);

  const activeCount =
    filters.category.length +
    filters.seating.length +
    filters.scenery.length +
    [filters.noiseMax, filters.outletsMin, filters.wifiMin, filters.ratingMin, filters.busyMax, filters.maxWalkMin].filter(
      (v) => v != null,
    ).length;

  return { filters, setFilters, clearFilters, activeCount };
}
