import { HttpError } from '../errors.js';
import { toApiLocation } from '../services/locations.js';
import { toApiReview } from './shape.js';

const REVIEW_SELECT = '*, profiles(username)';

function check({ data, error }) {
  if (error) {
    if (error.code === '23505') throw new HttpError(409, 'You already reviewed this spot. Edit your existing review instead.');
    throw new HttpError(500, 'Database error', error.message);
  }
  return data;
}

/** Data access backed by Supabase Postgres (uses the service-role client). */
export function createSupabaseRepo(supabase) {
  return {
    kind: 'supabase',

    async listLocations() {
      const [rows, stats] = await Promise.all([
        supabase.from('locations').select('*').then(check),
        supabase.from('location_stats').select('*').then(check),
      ]);
      const byId = new Map(stats.map((s) => [s.location_id, s]));
      return rows.map((r) => toApiLocation(r, byId.get(r.id)));
    },

    async getLocation(id) {
      const [row, stats] = await Promise.all([
        supabase.from('locations').select('*').eq('id', id).maybeSingle().then(check),
        supabase.from('location_stats').select('*').eq('location_id', id).maybeSingle().then(check),
      ]);
      return row ? toApiLocation(row, stats) : null;
    },

    async listReviews(locationId) {
      const rows = await supabase
        .from('reviews')
        .select(REVIEW_SELECT)
        .eq('location_id', locationId)
        .order('created_at', { ascending: false })
        .then(check);
      return rows.map(toApiReview);
    },

    async listReviewsByUser(userId) {
      const rows = await supabase
        .from('reviews')
        .select(`${REVIEW_SELECT}, locations(name)`)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .then(check);
      return rows.map(toApiReview);
    },

    async getReview(id) {
      const row = await supabase.from('reviews').select(REVIEW_SELECT).eq('id', id).maybeSingle().then(check);
      return row ? toApiReview(row) : null;
    },

    async createReview(userId, locationId, data) {
      const row = await supabase
        .from('reviews')
        .insert({ ...data, user_id: userId, location_id: locationId })
        .select(REVIEW_SELECT)
        .single()
        .then(check);
      return toApiReview(row);
    },

    async updateReview(id, data) {
      const row = await supabase
        .from('reviews')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select(REVIEW_SELECT)
        .single()
        .then(check);
      return toApiReview(row);
    },

    async deleteReview(id) {
      await supabase.from('reviews').delete().eq('id', id).then(check);
    },
  };
}
