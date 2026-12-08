import { randomUUID } from 'node:crypto';
import { HttpError } from '../errors.js';
import { toApiLocation } from '../services/locations.js';
import { toApiReview } from './shape.js';

/**
 * In-memory data access with the same interface as the Supabase repo.
 * Used by tests, and as a fallback so the frontend can be developed before
 * Supabase keys are configured (data resets on restart).
 */
export function createMemoryRepo({ locations, reviews = [], usernames = {} }) {
  const reviewRows = reviews.map((r) => ({ ...r }));
  const nameOf = (userId) => usernames[userId] ?? `user_${userId.slice(0, 6)}`;

  const statsFor = (locationId) => {
    const rs = reviewRows.filter((r) => r.location_id === locationId);
    if (!rs.length) return undefined;
    const avg = (k) => rs.reduce((s, r) => s + r[k], 0) / rs.length;
    return {
      review_count: rs.length,
      avg_rating: avg('rating'),
      avg_noise: avg('noise'),
      avg_outlets: avg('outlets'),
      avg_wifi: avg('wifi'),
      avg_seating: avg('seating'),
    };
  };
  const shape = (r) =>
    toApiReview({
      ...r,
      username: nameOf(r.user_id),
      locations: { name: locations.find((l) => l.id === r.location_id)?.name },
    });
  const newestFirst = (a, b) => b.created_at.localeCompare(a.created_at);

  return {
    kind: 'memory',

    async listLocations() {
      return locations.map((l) => toApiLocation(l, statsFor(l.id)));
    },

    async getLocation(id) {
      const row = locations.find((l) => l.id === id);
      return row ? toApiLocation(row, statsFor(id)) : null;
    },

    async listReviews(locationId) {
      return reviewRows.filter((r) => r.location_id === locationId).sort(newestFirst).map(shape);
    },

    async listReviewsByUser(userId) {
      return reviewRows.filter((r) => r.user_id === userId).sort(newestFirst).map(shape);
    },

    async getReview(id) {
      const row = reviewRows.find((r) => r.id === id);
      return row ? shape(row) : null;
    },

    async createReview(userId, locationId, data) {
      if (reviewRows.some((r) => r.user_id === userId && r.location_id === locationId)) {
        throw new HttpError(409, 'You already reviewed this spot. Edit your existing review instead.');
      }
      const now = new Date().toISOString();
      const row = { id: randomUUID(), user_id: userId, location_id: locationId, ...data, created_at: now, updated_at: now };
      reviewRows.push(row);
      return shape(row);
    },

    async updateReview(id, data) {
      const row = reviewRows.find((r) => r.id === id);
      Object.assign(row, data, { updated_at: new Date().toISOString() });
      return shape(row);
    },

    async deleteReview(id) {
      const i = reviewRows.findIndex((r) => r.id === id);
      if (i >= 0) reviewRows.splice(i, 1);
    },
  };
}
