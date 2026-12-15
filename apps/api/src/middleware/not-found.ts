import type { NextFunction, Request, Response } from 'express';
import { NotFoundError } from '../shared/errors/app-error.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError('Route not found.'));
}
