import { NextFunction, Request, Response } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env';
import { JwtUserPayload, UserRole } from '../types/express';
import { AppError } from '../utils/app-error';

const extractToken = (authHeader: string | undefined): string | null => {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/);
  if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') return parts[1];
  if (parts.length === 1) return parts[0];
  return null;
};

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const token = extractToken(req.headers.authorization);
  if (!token) return next(new AppError(401, 'Authentication token is missing'));

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    const rawId = decoded.id;
    const rawRole = decoded.role;
    const numericId =
      typeof rawId === 'number'
        ? rawId
        : typeof rawId === 'string' && /^\d+$/.test(rawId)
          ? Number(rawId)
          : NaN;

    if (
      !Number.isSafeInteger(numericId) ||
      numericId <= 0 ||
      (rawRole !== 'attendee' && rawRole !== 'organizer')
    ) {
      return next(new AppError(401, 'Invalid authentication token payload'));
    }

    req.user = { id: numericId, role: rawRole as UserRole };
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired authentication token'));
  }
};

export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(new AppError(401, 'Authentication required'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'You do not have permission to perform this action'));
    }
    return next();
  };
};
