import { Router, type RequestHandler } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { usersController, type UsersController } from './users.controller.js';

export interface UsersRouterDeps {
  controller?: UsersController;
  authenticateMiddleware?: RequestHandler;
}

export function createUsersRouter(deps: UsersRouterDeps = {}): Router {
  const router = Router();
  const controller = deps.controller ?? usersController;
  const authMiddleware = deps.authenticateMiddleware ?? authenticate;

  router.get('/me', authMiddleware, controller.getMe);

  return router;
}

export const usersRouter = createUsersRouter();
