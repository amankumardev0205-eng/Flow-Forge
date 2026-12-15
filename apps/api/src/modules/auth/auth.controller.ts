import type { NextFunction, Request, Response } from 'express';
import { getLazyEnv } from '../../config/lazy-env.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import { setNoStoreHeader } from '../../shared/http/cache-control.js';
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  setCsrfCookie,
  type AuthCookieConfig,
} from '../../shared/security/cookies.js';
import { generateCsrfToken as defaultGenerateCsrfToken } from '../../shared/security/csrf.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';
import { authService as defaultAuthService } from './auth.service.js';
import type { AuthSessionResult, LogoutResult } from './auth.types.js';

export type AuthControllerConfig = AuthCookieConfig & {
  JWT_ACCESS_SECRET: string;
};

export interface AuthControllerDeps {
  authService?: {
    register: (input: RegisterInput) => Promise<AuthSessionResult>;
    login: (input: LoginInput) => Promise<AuthSessionResult>;
    refresh: (rawRefreshToken: string | undefined) => Promise<AuthSessionResult>;
    logout: (rawRefreshToken: string | undefined) => Promise<LogoutResult>;
  };
  getConfig?: () => Promise<AuthControllerConfig>;
  generateCsrfToken?: (secret: string) => string;
}

function getRefreshCookieToken(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const rawToken = cookies?.[REFRESH_COOKIE_NAME];
  return typeof rawToken === 'string' ? rawToken : undefined;
}

function sendSessionResponse(
  req: Request,
  res: Response,
  statusCode: 200 | 201,
  result: AuthSessionResult,
  config: AuthCookieConfig,
): void {
  setAuthCookies(
    res,
    {
      refreshToken: result.refreshToken,
      csrfToken: result.csrfToken,
    },
    config,
  );
  setNoStoreHeader(res);

  res.status(statusCode).json({
    data: {
      user: result.user,
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      csrfToken: result.csrfToken,
    },
    meta: {
      requestId: req.requestId,
    },
  });
}

export function createAuthController(deps: AuthControllerDeps = {}) {
  const service = deps.authService ?? defaultAuthService;
  const getConfig = deps.getConfig ?? getLazyEnv;
  const createCsrfToken = deps.generateCsrfToken ?? defaultGenerateCsrfToken;

  async function getCsrf(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = await getConfig();
      const csrfToken = createCsrfToken(config.JWT_ACCESS_SECRET);
      setCsrfCookie(res, csrfToken, config);
      setNoStoreHeader(res);

      res.status(200).json({
        data: { csrfToken },
        meta: { requestId: req.requestId },
      });
    } catch (error) {
      next(error);
    }
  }

  async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = await getConfig();
      const result = await service.register(req.body as RegisterInput);
      sendSessionResponse(req, res, 201, result, config);
    } catch (error) {
      next(error);
    }
  }

  async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = await getConfig();
      const result = await service.login(req.body as LoginInput);
      sendSessionResponse(req, res, 200, result, config);
    } catch (error) {
      next(error);
    }
  }

  async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    let config: AuthControllerConfig | undefined;
    try {
      config = await getConfig();
      const result = await service.refresh(getRefreshCookieToken(req));
      sendSessionResponse(req, res, 200, result, config);
    } catch (error) {
      if (config && error instanceof UnauthorizedError) {
        clearAuthCookies(res, config);
        setNoStoreHeader(res);
      }
      next(error);
    }
  }

  async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = await getConfig();
      const result = await service.logout(getRefreshCookieToken(req));
      clearAuthCookies(res, config);
      setNoStoreHeader(res);

      res.status(200).json({
        data: { revoked: result.revoked },
        meta: { requestId: req.requestId },
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    getCsrf,
    register,
    login,
    refresh,
    logout,
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
export const authController = createAuthController();
