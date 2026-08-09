import type { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from '../utils/errors.js';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      ...req.body,
      ...req.query,
      ...req.params,
    });
    if (!result.success) {
      const first = result.error.issues[0];
      throw new AppError(first?.message ?? 'Invalid request data.', 422, 'VALIDATION_ERROR');
    }
    next();
  };
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Resource not found.' } });
}

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  const e = err as { status?: number; code?: string; message?: string; name?: string; type?: string; issues?: unknown[] };
  if (res.headersSent) {
    next(err);
    return;
  }

  if (e.name === 'MulterError') {
    res.status(400).json({ error: { code: 'UPLOAD_ERROR', message: 'File upload failed: ' + e.message } });
    return;
  }

  if (e.name === 'ZodError' || Array.isArray(e.issues)) {
    const first = (e.issues as { message?: string }[])[0];
    res.status(422).json({ error: { code: 'VALIDATION_ERROR', message: first?.message ?? 'Invalid request data.' } });
    return;
  }

  const status = e.status ?? 500;
  const code = e.code ?? 'INTERNAL_ERROR';
  const message = status === 500 ? 'Something went wrong on our side. Please try again.' : (e.message ?? 'Request failed.');
  if (status === 500) {
    // eslint-disable-next-line no-console
    console.error('Server error:', err);
  }
  res.status(status).json({ error: { code, message } });
}
