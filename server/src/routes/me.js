import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

export function meRouter({ repo, verifyToken }) {
  const router = Router();
  router.use(requireAuth(verifyToken));

  // GET /api/me/reviews
  router.get('/reviews', async (req, res) => {
    res.json({ data: await repo.listReviewsByUser(req.user.id) });
  });

  return router;
}
