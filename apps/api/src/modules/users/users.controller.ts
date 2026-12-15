import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import { setNoStoreHeader } from '../../shared/http/cache-control.js';
import { usersService as defaultUsersService } from './users.service.js';
import type { PublicUser } from './users.types.js';

export interface UsersControllerDeps {
  usersService?: {
    getCurrentUser: (userId: string) => Promise<PublicUser>;
  };
}

export function createUsersController(deps: UsersControllerDeps = {}) {
  const service = deps.usersService ?? defaultUsersService;

  async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.auth?.userId;
      if (!userId) {
        throw new UnauthorizedError('Authentication is required.');
      }

      const user = await service.getCurrentUser(userId);
      setNoStoreHeader(res);
      res.status(200).json({
        data: { user },
        meta: { requestId: req.requestId },
      });
    } catch (error) {
      next(error);
    }
  }

  return {
    getMe,
  };
}

export type UsersController = ReturnType<typeof createUsersController>;
export const usersController = createUsersController();
