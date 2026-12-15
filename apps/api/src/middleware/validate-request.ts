import type { NextFunction, Request, Response } from 'express';
import type { ZodIssue, ZodTypeAny } from 'zod';
import { BadRequestError, type ValidationIssue } from '../shared/errors/app-error.js';

export interface RequestValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

function formatZodIssues(issues: ZodIssue[], fallbackTarget: string): ValidationIssue[] {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join('.') : fallbackTarget,
    message: issue.message,
  }));
}

export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const allIssues: ValidationIssue[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (result.success) {
        req.params = result.data as Request['params'];
      } else {
        allIssues.push(...formatZodIssues(result.error.issues, 'params'));
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (result.success) {
        req.query = result.data as Request['query'];
      } else {
        allIssues.push(...formatZodIssues(result.error.issues, 'query'));
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (result.success) {
        req.body = result.data;
      } else {
        allIssues.push(...formatZodIssues(result.error.issues, 'body'));
      }
    }

    if (allIssues.length > 0) {
      next(
        new BadRequestError('Please check the submitted fields.', 'VALIDATION_ERROR', allIssues),
      );
      return;
    }

    next();
  };
}
