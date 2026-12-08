import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { errorHandler, notFound } from './middleware/errors.js';
import { locationsRouter } from './routes/locations.js';
import { meRouter } from './routes/me.js';
import { reviewsRouter } from './routes/reviews.js';
import { createScheduleStore } from './services/schedules.js';

/**
 * Builds the Express app. Dependencies are injected so tests can pass an
 * in-memory repo and a fake token verifier.
 */
export function createApp({ repo, verifyToken, corsOrigins = [], getSchedules = createScheduleStore(), clientDir }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigins.length ? corsOrigins : true }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, store: repo.kind }));

  const deps = { repo, verifyToken, getSchedules };
  app.use('/api/locations', locationsRouter(deps));
  app.use('/api/reviews', reviewsRouter(deps));
  app.use('/api/me', meRouter(deps));

  app.use('/api', notFound);
  if (clientDir) {
    app.use(express.static(clientDir));
    // React routes must also work when opened directly or refreshed.
    app.get(['/', '/spots/:id', '/login', '/signup', '/forgot-password', '/reset-password', '/me'], (_req, res) => {
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
