import { Router } from 'express';
import { HttpError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { reviewSchema } from '../validation.js';

export function reviewsRouter({ repo, verifyToken }) {
  const router = Router();
  router.use(requireAuth(verifyToken));

  async function loadOwned(req) {
    const review = await repo.getReview(req.params.id);
    if (!review) throw new HttpError(404, 'Review not found.');
    if (review.userId !== req.user.id) throw new HttpError(403, 'You can only change your own reviews.');
    return review;
  }

  // PUT /api/reviews/:id   (owner only)
  router.put('/:id', async (req, res) => {
    await loadOwned(req);
    const body = reviewSchema.parse(req.body ?? {});
    res.json({ data: await repo.updateReview(req.params.id, body) });
  });

  // DELETE /api/reviews/:id   (owner only)
  router.delete('/:id', async (req, res) => {
    await loadOwned(req);
    await repo.deleteReview(req.params.id);
    res.status(204).end();
  });

  return router;
}
