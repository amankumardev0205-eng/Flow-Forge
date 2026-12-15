import { Router, type RequestHandler } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import { authRateLimiter, refreshRateLimiter } from '../../middleware/rate-limit.js';
import { validateRequest } from '../../middleware/validate-request.js';
import { verifyCsrf } from '../../middleware/verify-csrf.js';
import { verifyOrigin } from '../../middleware/verify-origin.js';
import { authController, type AuthController } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schema.js';

export interface AuthRouterDeps {
  controller?: AuthController;
  authLimiter?: RateLimitRequestHandler;
  refreshLimiter?: RateLimitRequestHandler;
  originMiddleware?: RequestHandler;
  csrfMiddleware?: RequestHandler;
}

export function createAuthRouter(deps: AuthRouterDeps = {}): Router {
  const router = Router();
  const controller = deps.controller ?? authController;
  const authLimiter = deps.authLimiter ?? authRateLimiter;
  const refreshLimiter = deps.refreshLimiter ?? refreshRateLimiter;
  const originGuard = deps.originMiddleware ?? verifyOrigin;
  const csrfGuard = deps.csrfMiddleware ?? verifyCsrf;

  router.get('/csrf', controller.getCsrf);

  router.post(
    '/register',
    authLimiter,
    originGuard,
    csrfGuard,
    validateRequest({ body: registerSchema }),
    controller.register,
  );

  router.post(
    '/login',
    authLimiter,
    originGuard,
    csrfGuard,
    validateRequest({ body: loginSchema }),
    controller.login,
  );

  router.post('/refresh', refreshLimiter, originGuard, csrfGuard, controller.refresh);

  router.post('/logout', refreshLimiter, originGuard, csrfGuard, controller.logout);

  return router;
}

export const authRouter = createAuthRouter();
