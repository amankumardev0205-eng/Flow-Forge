import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createUsersService } from '../src/modules/users/users.service.js';
import { SAFE_USER_SELECT } from '../src/modules/users/users.types.js';
import { UnauthorizedError } from '../src/shared/errors/app-error.js';

const VALID_USER_ID = 'e80f8489-f209-468f-b225-24a129b234dd';

describe('usersService.getCurrentUser', () => {
  it('retrieves safe user profile using SAFE_USER_SELECT without passwordHash', async () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    const safeUser = {
      id: VALID_USER_ID,
      name: 'FlowForge User',
      email: 'user@flowforge.dev',
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    };

    const findUnique = vi.fn().mockResolvedValue(safeUser);
    const service = createUsersService({
      prisma: { user: { findUnique } } as unknown as PrismaClient,
    });

    const result = await service.getCurrentUser(VALID_USER_ID);

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: VALID_USER_ID },
      select: SAFE_USER_SELECT,
    });
    expect(SAFE_USER_SELECT).not.toHaveProperty('passwordHash');
    expect(result).toEqual(safeUser);
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('throws UnauthorizedError (401) when user is missing or userId is invalid', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const service = createUsersService({
      prisma: { user: { findUnique } } as unknown as PrismaClient,
    });

    await expect(service.getCurrentUser('not-a-uuid')).rejects.toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
    expect(findUnique).not.toHaveBeenCalled();

    const missingErr = await service.getCurrentUser(VALID_USER_ID).catch((err: unknown) => err);
    expect(missingErr).toBeInstanceOf(UnauthorizedError);
    expect((missingErr as UnauthorizedError).statusCode).toBe(401);
  });
});
