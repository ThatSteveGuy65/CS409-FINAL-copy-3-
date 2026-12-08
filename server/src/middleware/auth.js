import { HttpError } from '../errors.js';

/**
 * Requires a Supabase access token in `Authorization: Bearer <token>`.
 * `verifyToken(token)` resolves to `{ id, email }` or null.
 */
export function requireAuth(verifyToken) {
  return async (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) {
      return next(new HttpError(401, 'Please log in to do that.'));
    }
    try {
      const user = await verifyToken(token);
      if (!user) return next(new HttpError(401, 'Your session has expired. Please log in again.'));
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}
