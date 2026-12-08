import { z } from 'zod';
import { HttpError } from '../errors.js';

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'Not found'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      error: { message: 'Some fields are invalid.', details: z.flattenError(err) },
    });
  }
  const status = err instanceof HttpError ? err.status : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: {
      message: status >= 500 && !(err instanceof HttpError) ? 'Something went wrong on our end.' : err.message,
      ...(err.details && status < 500 ? { details: err.details } : {}),
    },
  });
}
