import type { Filters, Review, ReviewInput, StudySpot, SpotSchedule } from '../types';
import { supabase } from './supabase';

const API = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: { fieldErrors?: Record<string, string[]> },
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('content-type', 'application/json');
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  if (token) headers.set('authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API}/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, json.error?.message ?? `Request failed (${res.status})`, json.error?.details);
  return json as T;
}

export interface Origin {
  lat: number;
  lng: number;
}

function toQuery(filters: Partial<Filters>, origin?: Origin | null) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  if (origin) {
    p.set('lat', origin.lat.toFixed(5));
    p.set('lng', origin.lng.toFixed(5));
  } else {
    p.delete('maxWalkMin');
    if (p.get('sort') === 'distance') p.delete('sort');
  }
  // The API defaults to campus time, regardless of the browser's time zone.
  return p.toString();
}

export const api = {
  getSchedule: (id: string, date?: string, time?: string, signal?: AbortSignal) => {
    const query = new URLSearchParams();
    if (date) query.set('date', date);
    if (time) query.set('time', time);
    return request<{ data: SpotSchedule }>(`/locations/${encodeURIComponent(id)}/schedule?${query}`, { signal }).then((r) => r.data);
  },
  listSpots: (filters: Filters, origin?: Origin | null) =>
    request<{ data: StudySpot[]; meta: { count: number; total: number } }>(`/locations?${toQuery(filters, origin)}`),
  getSpot: (id: string, origin?: Origin | null) =>
    request<{ data: StudySpot }>(`/locations/${encodeURIComponent(id)}?${toQuery({}, origin)}`).then((r) => r.data),
  listReviews: (id: string) =>
    request<{ data: Review[] }>(`/locations/${encodeURIComponent(id)}/reviews`).then((r) => r.data),
  createReview: (id: string, input: ReviewInput) =>
    request<{ data: Review }>(`/locations/${encodeURIComponent(id)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(input),
    }).then((r) => r.data),
  updateReview: (reviewId: string, input: ReviewInput) =>
    request<{ data: Review }>(`/reviews/${reviewId}`, { method: 'PUT', body: JSON.stringify(input) }).then((r) => r.data),
  deleteReview: (reviewId: string) => request<void>(`/reviews/${reviewId}`, { method: 'DELETE' }),
  myReviews: () => request<{ data: Review[] }>('/me/reviews').then((r) => r.data),
};
