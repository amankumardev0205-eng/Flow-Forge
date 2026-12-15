import type { NextFunction, Request, Response } from 'express';
import { getLazyEnv } from '../config/lazy-env.js';
import { ForbiddenError } from '../shared/errors/app-error.js';
import { CSRF_COOKIE_NAME } from '../shared/security/cookies.js';
import { verifyDoubleSubmitCsrf } from '../shared/security/csrf.js';

export const CSRF_HEADER_NAME = 'X-CSRF-Token';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createVerifyCsrfMiddleware(explicitSecret?: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (req.method && SAFE_HTTP_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    let secret: string;
    try {
      secret = explicitSecret ?? (await getLazyEnv()).JWT_ACCESS_SECRET;
    } catch (error) {
      next(error);
      return;
    }

    const cookies = req.cookies as Record<string, unknown> | undefined;
    const cookieToken = cookies?.[CSRF_COOKIE_NAME];
    const headerToken = req.header(CSRF_HEADER_NAME);

    let isValid: boolean;
    try {
      isValid = verifyDoubleSubmitCsrf(cookieToken, headerToken, secret);
    } catch (error) {
      next(error);
      return;
    }

    if (!isValid) {
      next(new ForbiddenError('Invalid or missing CSRF token.', 'CSRF_TOKEN_INVALID'));
      return;
    }

    next();
  };
}

export const verifyCsrf = createVerifyCsrfMiddleware();
