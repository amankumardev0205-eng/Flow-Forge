import type { NextFunction, Request, Response } from 'express';
import { getLazyEnv } from '../config/lazy-env.js';
import { UnauthorizedError } from '../shared/errors/app-error.js';
import { verifyAccessToken } from '../shared/security/jwt.js';

function extractBearerToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (typeof authHeader !== 'string') {
    return null;
  }

  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }

  return token;
}

export function createAuthenticateMiddleware(explicitSecret?: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    delete req.auth;

    const token = extractBearerToken(req);
    if (!token) {
      next(new UnauthorizedError('Authentication is required.'));
      return;
    }

    let secret: string;
    try {
      secret = explicitSecret ?? (await getLazyEnv()).JWT_ACCESS_SECRET;
    } catch (error) {
      next(error);
      return;
    }

    try {
      const verified = await verifyAccessToken(token, secret);
      req.auth = { userId: verified.userId };
      next();
    } catch (error) {
      delete req.auth;
      next(error);
    }
  };
}

export const authenticate = createAuthenticateMiddleware();
