import { z } from 'zod';

export const CATEGORIES = ['library', 'academic', 'union', 'cafe', 'outdoor', 'recreation'];
export const SORTS = ['recommended', 'rating', 'distance', 'quiet', 'least-busy', 'name'];

const score = z.coerce.number().int().min(1).max(5);
const csv = z
  .string()
  .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean))
  .optional();

/** GET /api/locations query string. */
export const locationQuerySchema = z
  .object({
    q: z.string().max(100).optional(),
    category: csv.pipe(z.array(z.enum(CATEGORIES)).optional()),
    seating: csv,
    scenery: csv,
    noiseMax: score.optional(),
    outletsMin: score.optional(),
    wifiMin: score.optional(),
    ratingMin: z.coerce.number().min(1).max(5).optional(),
    busyMax: z.enum(['low', 'moderate']).optional(),
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    maxWalkMin: z.coerce.number().int().min(1).max(120).optional(),
    hour: z.coerce.number().int().min(0).max(23).optional(),
    sort: z.enum(SORTS).optional(),
  })
  .refine((v) => (v.lat == null) === (v.lng == null), { message: 'lat and lng must be given together' })
  .refine((v) => v.sort !== 'distance' || v.lat != null, { message: 'sort=distance needs lat and lng' });

/** Body for creating or replacing a review. */
export const reviewSchema = z.object({
  rating: score,
  noise: score,
  outlets: score,
  wifi: score,
  seating: score,
  body: z.string().trim().max(2000).default(''),
});
