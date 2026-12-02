import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { AppError, FieldValidationError } from '../utils/app-error';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export const validateRequest = (schemas: ValidationSchemas) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const fieldErrors: FieldValidationError[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          fieldErrors.push({ field: issue.path.join('.') || 'params', message: issue.message });
        }
      } else {
        req.params = result.data as Request['params'];
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          fieldErrors.push({ field: issue.path.join('.') || 'query', message: issue.message });
        }
      } else {
        Object.defineProperty(req, 'query', {
          value: result.data,
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          fieldErrors.push({ field: issue.path.join('.') || 'body', message: issue.message });
        }
      } else {
        req.body = result.data;
      }
    }

    if (fieldErrors.length > 0) {
      return next(new AppError(400, 'Validation Error', fieldErrors));
    }
    return next();
  };
};
