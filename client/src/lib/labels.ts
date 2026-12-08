import type { BusyLevel, Category, SortKey } from '../types';

export const CATEGORY_LABELS: Record<Category, string> = {
  library: 'Library',
  academic: 'Academic building',
  union: 'Student union',
  cafe: 'Café & lounge',
  outdoor: 'Outdoors',
  recreation: 'Recreation',
};

export const CATEGORY_EMOJI: Record<Category, string> = {
  library: '📚',
  academic: '🏛️',
  union: '🍽️',
  cafe: '☕',
  outdoor: '🌳',
  recreation: '🏃',
};

export const SEATING_OPTIONS = ['tables', 'desks', 'couches', 'booths', 'study-rooms', 'whiteboards', 'benches', 'outdoor'];
export const SCENERY_OPTIONS = ['natural-light', 'cozy', 'modern', 'historic', 'views', 'food-nearby', 'outdoor'];

export const SORT_LABELS: Record<SortKey, string> = {
  recommended: 'Recommended',
  rating: 'Highest rated',
  distance: 'Closest',
  quiet: 'Quietest',
  'least-busy': 'Least busy (sample)',
  name: 'Name (A–Z)',
};

export const BUSY_LABELS: Record<BusyLevel, string> = {
  closed: 'No sample',
  low: 'Low · sample',
  moderate: 'Moderate · sample',
  high: 'High · sample',
};

export const BUSY_STYLES: Record<BusyLevel, string> = {
  closed: 'bg-slate-100 text-slate-600',
  low: 'bg-emerald-50 text-emerald-800',
  moderate: 'bg-amber-50 text-amber-800',
  high: 'bg-rose-50 text-rose-800',
};

/** Scale wording for each 1–5 attribute, index 0 = score 1. */
export const SCALES = {
  noise: { label: 'Noise', words: ['Silent', 'Quiet', 'Moderate', 'Lively', 'Loud'] },
  outlets: { label: 'Outlets', words: ['None', 'Few', 'Some', 'Many', 'Every seat'] },
  wifi: { label: 'Wi-Fi', words: ['Poor', 'Spotty', 'OK', 'Good', 'Excellent'] },
  seating: { label: 'Seat availability', words: ['Hard to find', 'Limited', 'Usually some', 'Plenty', 'Always open'] },
} as const;

export type Attribute = keyof typeof SCALES;

export const scaleWord = (attr: Attribute, value: number) =>
  SCALES[attr].words[Math.min(4, Math.max(0, Math.round(value) - 1))];

export const humanize = (tag: string) => tag.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function formatHour(h: number) {
  const suffix = h < 12 ? 'a' : 'p';
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n}${suffix}`;
}

export function formatDistance(meters?: number, minutes?: number) {
  if (meters == null || minutes == null) return null;
  const miles = meters / 1609.34;
  return `${minutes} min walk · ${miles < 0.1 ? '<0.1' : miles.toFixed(1)} mi`;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
