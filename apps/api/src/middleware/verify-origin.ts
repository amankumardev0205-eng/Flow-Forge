import type { NextFunction, Request, Response } from 'express';
import { parseAllowedOrigins } from '../config/cors-options.js';
import { getLazyEnv } from '../config/lazy-env.js';
import { ForbiddenError } from '../shared/errors/app-error.js';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractNormalizedOrigin(rawUrl: string, requirePureOrigin: boolean): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }

    if (parsed.username || parsed.password) {
      return null;
    }

    if (requirePureOrigin) {
      if ((parsed.pathname !== '/' && parsed.pathname !== '') || parsed.search || parsed.hash) {
        return null;
      }
    }

    return parsed.origin;
  } catch {
    return null;
  }
}

export function createVerifyOriginMiddleware(explicitClientUrl?: string) {
  let cachedAllowedOrigins: Set<string> | null =
    explicitClientUrl !== undefined ? new Set(parseAllowedOrigins(explicitClientUrl)) : null;

  async function resolveAllowedOrigins(): Promise<Set<string>> {
    if (!cachedAllowedOrigins) {
      const env = await getLazyEnv();
      cachedAllowedOrigins = new Set(parseAllowedOrigins(env.CLIENT_URL));
    }

    return cachedAllowedOrigins;
  }

  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (req.method && SAFE_HTTP_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    let allowedOrigins: Set<string>;
    try {
      allowedOrigins = await resolveAllowedOrigins();
    } catch (error) {
      next(error);
      return;
    }

    const originHeader = req.header('origin');
    const candidateOrigin =
      originHeader !== undefined
        ? extractNormalizedOrigin(originHeader, true)
        : (() => {
            const refererHeader = req.header('referer');
            return typeof refererHeader === 'string'
              ? extractNormalizedOrigin(refererHeader, false)
              : null;
          })();

    if (!candidateOrigin || !allowedOrigins.has(candidateOrigin)) {
      next(new ForbiddenError('Origin verification failed.', 'FORBIDDEN_ORIGIN'));
      return;
    }

    next();
  };
}

export const verifyOrigin = createVerifyOriginMiddleware();
