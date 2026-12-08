import { Router } from 'express';
import { HttpError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { campusHour, filterAndSort, withContext } from '../services/locations.js';
import { locationQuerySchema, reviewSchema } from '../validation.js';
import { scheduleForLocation, scheduleQuerySchema } from '../services/schedules.js';

export function locationsRouter({ repo, verifyToken, getSchedules }) {
  const router = Router();

  // GET /api/locations?q=&category=&noiseMax=&outletsMin=&wifiMin=&ratingMin=
  //   &seating=&scenery=&busyMax=&lat=&lng=&maxWalkMin=&hour=&sort=
  router.get('/', async (req, res) => {
    const f = locationQuerySchema.parse(req.query);
    const hour = f.hour ?? campusHour();
    const origin = f.lat != null ? { lat: f.lat, lng: f.lng } : null;
    const all = (await repo.listLocations()).filter((l) => !l.archived).map((l) => withContext(l, { hour, origin }));
    const data = filterAndSort(all, f);
    res.json({ data, meta: { count: data.length, total: all.length, hour } });
  });

  // GET /api/locations/:id
  router.get('/:id', async (req, res) => {
    const location = await repo.getLocation(req.params.id);
    if (!location) throw new HttpError(404, 'Study spot not found.');
    const f = locationQuerySchema.parse(req.query);
    const hour = f.hour ?? campusHour();
    const origin = f.lat != null ? { lat: f.lat, lng: f.lng } : null;
    res.json({ data: withContext(location, { hour, origin }) });
  });

  router.get('/:id/schedule', async (req, res) => {
    const query = scheduleQuerySchema.parse(req.query);
    const location = await repo.getLocation(req.params.id);
    if (!location) throw new HttpError(404, 'Study spot not found.');
    if (location.archived) throw new HttpError(409, 'This study spot is closed.');
    res.json({ data: scheduleForLocation(await getSchedules(), location.id, query) });
  });

  // GET /api/locations/:id/reviews
  router.get('/:id/reviews', async (req, res) => {
    if (!(await repo.getLocation(req.params.id))) throw new HttpError(404, 'Study spot not found.');
    res.json({ data: await repo.listReviews(req.params.id) });
  });

  // POST /api/locations/:id/reviews   (auth)
  router.post('/:id/reviews', requireAuth(verifyToken), async (req, res) => {
    const location = await repo.getLocation(req.params.id);
    if (!location) throw new HttpError(404, 'Study spot not found.');
    if (location.archived) throw new HttpError(409, 'This spot is closed and no longer accepts new reviews.');
    const body = reviewSchema.parse(req.body ?? {});
    const review = await repo.createReview(req.user.id, req.params.id, body);
    res.status(201).location(`/api/reviews/${review.id}`).json({ data: review });
  });

  return router;
}
