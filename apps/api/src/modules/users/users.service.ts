import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { prisma as defaultPrisma } from '../../lib/prisma.js';
import { UnauthorizedError } from '../../shared/errors/app-error.js';
import { SAFE_USER_SELECT, type PublicUser } from './users.types.js';

const uuidSchema = z.string().uuid();

export interface UsersServiceDeps {
  prisma?: PrismaClient;
}

export function createUsersService(deps: UsersServiceDeps = {}) {
  const prisma = deps.prisma ?? defaultPrisma;

  async function getCurrentUser(userId: string): Promise<PublicUser> {
    if (!uuidSchema.safeParse(userId).success) {
      throw new UnauthorizedError('Authentication is required.');
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new UnauthorizedError('Authentication is required.');
    }

    return user;
  }

  return {
    getCurrentUser,
  };
}

export const usersService = createUsersService();
