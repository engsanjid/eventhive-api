import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app-error';

interface PgErrorLike {
  code?: string;
  constraint?: string;
  detail?: string;
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  if (err instanceof AppError) {
    const payload: { success: false; message: string; errors?: AppError['errors'] } = {
      success: false,
      message: err.message,
    };
    if (err.errors && err.errors.length > 0) payload.errors = err.errors;
    return res.status(err.statusCode).json(payload);
  }

  const pgErr = err as PgErrorLike;
  if (pgErr && typeof pgErr.code === 'string') {
    if (pgErr.code === '23505') {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }
    if (pgErr.code === '23514' || pgErr.code === '22P02') {
      return res.status(400).json({ success: false, message: 'Invalid request data' });
    }
    if (pgErr.code === '23503') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reference or conflicting resource state',
      });
    }
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ success: false, message: 'Internal Server Error' });
};
