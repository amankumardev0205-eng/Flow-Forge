import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { createAuthService } from '../src/modules/auth/auth.service.js';
import type { AuthRuntimeConfig, AuthServiceDeps } from '../src/modules/auth/auth.types.js';
import { ConflictError } from '../src/shared/errors/app-error.js';
import { verifyDoubleSubmitCsrf } from '../src/shared/security/csrf.js';
import { verifyAccessToken } from '../src/shared/security/jwt.js';
import { hashPassword } from '../src/shared/security/password.js';
import { hashToken } from '../src/shared/security/tokens.js';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredRefreshSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  lastUsedAt: Date | null;
}

const TEST_CONFIG: AuthRuntimeConfig = {
  JWT_ACCESS_SECRET: 'flowforge-auth-service-test-secret-32-chars-min',
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
};

function selectPublicUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/**
 * In-memory stateful Prisma double with real snapshot/rollback transaction semantics.
 */
function createInMemoryPrisma(
  initialUsers: StoredUser[] = [],
  initialSessions: StoredRefreshSession[] = [],
) {
  let users = initialUsers.map((u) => ({ ...u }));
  let sessions = initialSessions.map((s) => ({ ...s }));

  function buildDelegates(
    getUsers: () => StoredUser[],
    setUsers: (next: StoredUser[]) => void,
    getSessions: () => StoredRefreshSession[],
    setSessions: (next: StoredRefreshSession[]) => void,
  ) {
    return {
      user: {
        findUnique: async (args: {
          where: { id?: string; email?: string };
          select?: Record<string, boolean>;
        }) => {
          const found = getUsers().find((u) =>
            args.where.email !== undefined ? u.email === args.where.email : u.id === args.where.id,
          );
          if (!found) {
            return null;
          }
          return args.select?.passwordHash ? { ...found } : selectPublicUser(found);
        },
        create: async (args: { data: { name: string; email: string; passwordHash: string } }) => {
          const current = getUsers();
          if (current.some((u) => u.email === args.data.email)) {
            throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
              code: 'P2002',
              clientVersion: '6.19.3',
              meta: { modelName: 'User', target: ['email'] },
            });
          }

          const now = new Date();
          const created: StoredUser = {
            id: randomUUID(),
            name: args.data.name,
            email: args.data.email,
            passwordHash: args.data.passwordHash,
            avatarUrl: null,
            createdAt: now,
            updatedAt: now,
          };
          setUsers([...current, created]);
          return selectPublicUser(created);
        },
      },
      refreshSession: {
        findUnique: async (args: { where: { tokenHash: string } }) => {
          const found = getSessions().find((s) => s.tokenHash === args.where.tokenHash);
          if (!found) {
            return null;
          }
          const owner = getUsers().find((u) => u.id === found.userId);
          if (!owner) {
            return null;
          }
          return {
            ...found,
            user: selectPublicUser(owner),
          };
        },
        create: async (args: { data: { userId: string; tokenHash: string; expiresAt: Date } }) => {
          const current = getSessions();
          if (current.some((s) => s.tokenHash === args.data.tokenHash)) {
            throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
              code: 'P2002',
              clientVersion: '6.19.3',
              meta: { modelName: 'RefreshSession', target: ['tokenHash'] },
            });
          }
          const created: StoredRefreshSession = {
            id: randomUUID(),
            userId: args.data.userId,
            tokenHash: args.data.tokenHash,
            expiresAt: args.data.expiresAt,
            revokedAt: null,
            createdAt: new Date(),
            lastUsedAt: null,
          };
          setSessions([...current, created]);
          return created;
        },
        updateMany: async (args: {
          where: {
            id?: string;
            userId?: string;
            tokenHash?: string;
            revokedAt?: null;
            expiresAt?: { gt: Date };
          };
          data: { revokedAt?: Date; lastUsedAt?: Date };
        }) => {
          let count = 0;
          const next = getSessions().map((session) => {
            const matchesId = args.where.id === undefined || session.id === args.where.id;
            const matchesUser =
              args.where.userId === undefined || session.userId === args.where.userId;
            const matchesHash =
              args.where.tokenHash === undefined || session.tokenHash === args.where.tokenHash;
            const matchesRevoked = args.where.revokedAt === undefined || session.revokedAt === null;
            const matchesExpiry =
              args.where.expiresAt === undefined || session.expiresAt > args.where.expiresAt.gt;

            if (matchesId && matchesUser && matchesHash && matchesRevoked && matchesExpiry) {
              count += 1;
              return {
                ...session,
                ...(args.data.revokedAt !== undefined ? { revokedAt: args.data.revokedAt } : {}),
                ...(args.data.lastUsedAt !== undefined ? { lastUsedAt: args.data.lastUsedAt } : {}),
              };
            }
            return session;
          });
          setSessions(next);
          return { count };
        },
      },
    };
  }

  const rootDelegates = buildDelegates(
    () => users,
    (next) => {
      users = next;
    },
    () => sessions,
    (next) => {
      sessions = next;
    },
  );

  const client = {
    ...rootDelegates,
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      let txUsers = users.map((u) => ({ ...u }));
      let txSessions = sessions.map((s) => ({ ...s }));
      const txDelegates = buildDelegates(
        () => txUsers,
        (next) => {
          txUsers = next;
        },
        () => txSessions,
        (next) => {
          txSessions = next;
        },
      );

      const result = await fn(txDelegates);
      users = txUsers;
      sessions = txSessions;
      return result;
    },
  } as unknown as PrismaClient;

  return {
    client,
    getUsers: () => users,
    getSessions: () => sessions,
  };
}

function createServiceWithDb(
  db: ReturnType<typeof createInMemoryPrisma>,
  overrides: Partial<AuthServiceDeps> = {},
) {
  return createAuthService({
    prisma: db.client,
    getConfig: async () => TEST_CONFIG,
    ...overrides,
  });
}

describe('authService', () => {
  it('registers a user with normalized email, Argon2id password hash, SHA-256 session hash, and valid tokens', async () => {
    const db = createInMemoryPrisma();
    const service = createServiceWithDb(db);

    const result = await service.register({
      name: '  Aman Singh  ',
      email: '  Aman@FlowForge.Dev ',
      password: 'Password123',
    });

    expect(result.user.email).toBe('aman@flowforge.dev');
    expect(result.user.name).toBe('Aman Singh');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(result.expiresIn).toBe(900);
    expect(
      verifyDoubleSubmitCsrf(result.csrfToken, result.csrfToken, TEST_CONFIG.JWT_ACCESS_SECRET),
    ).toBe(true);

    const verifiedJwt = await verifyAccessToken(result.accessToken, TEST_CONFIG.JWT_ACCESS_SECRET);
    expect(verifiedJwt.userId).toBe(result.user.id);

    const storedUsers = db.getUsers();
    expect(storedUsers).toHaveLength(1);
    expect(storedUsers[0]?.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(storedUsers[0]?.passwordHash).not.toContain('Password123');

    const storedSessions = db.getSessions();
    expect(storedSessions).toHaveLength(1);
    expect(storedSessions[0]?.tokenHash).toBe(hashToken(result.refreshToken));
    expect(storedSessions[0]?.tokenHash).not.toBe(result.refreshToken);
  });

  it('rejects duplicate registration across email casing variants with ConflictError (409)', async () => {
    const db = createInMemoryPrisma();
    const service = createServiceWithDb(db);

    await service.register({
      name: 'First User',
      email: 'member@flowforge.dev',
      password: 'Password123',
    });

    const dupError = await service
      .register({
        name: 'Second User',
        email: '  MEMBER@FlowForge.Dev ',
        password: 'Password123',
      })
      .catch((err: unknown) => err);

    expect(dupError).toBeInstanceOf(ConflictError);
    expect((dupError as ConflictError).statusCode).toBe(409);
    expect(db.getUsers()).toHaveLength(1);
    expect(db.getSessions()).toHaveLength(1);
  });

  it('does not misclassify non-email P2002 collisions (such as tokenHash) as duplicate-email ConflictError', async () => {
    const db = createInMemoryPrisma();
    const constantRefreshToken = 'constant-token-for-collision-test-1234567890';
    const service = createServiceWithDb(db, {
      generateRefreshToken: () => constantRefreshToken,
    });

    await service.register({
      name: 'First User',
      email: 'first@flowforge.dev',
      password: 'Password123',
    });

    const tokenCollisionErr = await service
      .register({
        name: 'Second User',
        email: 'second@flowforge.dev',
        password: 'Password123',
      })
      .catch((err: unknown) => err);

    expect(tokenCollisionErr).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect(tokenCollisionErr).not.toBeInstanceOf(ConflictError);
    expect((tokenCollisionErr as Prisma.PrismaClientKnownRequestError).code).toBe('P2002');
    expect(db.getUsers().some((u) => u.email === 'second@flowforge.dev')).toBe(false);
    expect(db.getSessions()).toHaveLength(1);
  });

  it('rejects invalid register and login payloads with ZodError before DB or password work', async () => {
    const db = createInMemoryPrisma();
    const txSpy = vi.spyOn(db.client, '$transaction');
    const findUniqueSpy = vi.spyOn(db.client.user, 'findUnique');
    const hashSpy = vi.fn();
    const verifySpy = vi.fn();
    const dummySpy = vi.fn();

    const service = createServiceWithDb(db, {
      hashPassword: hashSpy,
      verifyPassword: verifySpy,
      verifyDummyPassword: dummySpy,
    });

    await expect(
      service.register({
        name: 'A',
        email: 'not-an-email',
        password: 'weak',
      }),
    ).rejects.toBeInstanceOf(ZodError);
    expect(hashSpy).not.toHaveBeenCalled();
    expect(txSpy).not.toHaveBeenCalled();

    await expect(
      service.login({
        email: 'not-an-email',
        password: '',
      }),
    ).rejects.toBeInstanceOf(ZodError);
    expect(findUniqueSpy).not.toHaveBeenCalled();
    expect(verifySpy).not.toHaveBeenCalled();
    expect(dummySpy).not.toHaveBeenCalled();
  });

  it('logs in registered users and rejects unknown emails, wrong passwords, and legacy !seeded-unusable hashes', async () => {
    const now = new Date();
    const seededDashUser: StoredUser = {
      id: 'e80f8489-f209-468f-b225-24a129b234dd',
      name: 'FlowForge Demo',
      email: 'demo@flowforge.local',
      passwordHash: '!seeded-unusable-0123456789abcdef0123456789abcdef',
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    const seededDollarUser: StoredUser = {
      id: randomUUID(),
      name: 'Seeded Dollar',
      email: 'seeded@flowforge.local',
      passwordHash: '!seeded-unusable$salt$derived',
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    const activeUser: StoredUser = {
      id: randomUUID(),
      name: 'Active User',
      email: 'active@flowforge.dev',
      passwordHash: await hashPassword('ValidPass123'),
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    };

    const db = createInMemoryPrisma([seededDashUser, seededDollarUser, activeUser]);
    const dummySpy = vi.fn().mockResolvedValue(false);
    const service = createServiceWithDb(db, { verifyDummyPassword: dummySpy });

    const loginResult = await service.login({
      email: '  ACTIVE@FlowForge.Dev ',
      password: 'ValidPass123',
    });
    expect(loginResult.user.id).toBe(activeUser.id);
    expect(loginResult.user).not.toHaveProperty('passwordHash');
    expect(db.getSessions()).toHaveLength(1);

    await expect(
      service.login({ email: 'unknown@flowforge.dev', password: 'SomePassword1' }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });
    expect(dummySpy).toHaveBeenCalledTimes(1);

    await expect(
      service.login({ email: 'active@flowforge.dev', password: 'WrongPassword1' }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    await expect(
      service.login({ email: 'demo@flowforge.local', password: 'anything' }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    await expect(
      service.login({ email: 'seeded@flowforge.local', password: 'anything' }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    expect(db.getSessions()).toHaveLength(1);
  });

  it('rolls back DB writes on register, login, and refresh when JWT or CSRF generation fails', async () => {
    const db = createInMemoryPrisma();
    const baseService = createServiceWithDb(db);
    const seedReg = await baseService.register({
      name: 'Rollback Target',
      email: 'rollback@flowforge.dev',
      password: 'Password123',
    });

    const failingJwt = vi.fn().mockRejectedValue(new Error('JWT signing failure'));
    const failingCsrf = vi.fn(() => {
      throw new Error('CSRF failure');
    });

    const regFailService = createServiceWithDb(db, { signAccessToken: failingJwt });
    await expect(
      regFailService.register({
        name: 'Never Persisted',
        email: 'ghost@flowforge.dev',
        password: 'Password123',
      }),
    ).rejects.toThrow('JWT signing failure');
    expect(db.getUsers().some((u) => u.email === 'ghost@flowforge.dev')).toBe(false);
    expect(db.getSessions()).toHaveLength(1);

    const loginFailService = createServiceWithDb(db, { generateCsrfToken: failingCsrf });
    await expect(
      loginFailService.login({
        email: 'rollback@flowforge.dev',
        password: 'Password123',
      }),
    ).rejects.toThrow('CSRF failure');
    expect(db.getSessions()).toHaveLength(1);

    const refreshFailService = createServiceWithDb(db, { signAccessToken: failingJwt });
    await expect(refreshFailService.refresh(seedReg.refreshToken)).rejects.toThrow(
      'JWT signing failure',
    );
    expect(db.getSessions()).toHaveLength(1);
    expect(db.getSessions()[0]?.revokedAt).toBeNull();
    expect(db.getSessions()[0]?.tokenHash).toBe(hashToken(seedReg.refreshToken));
  });

  it('rotates valid refresh sessions and commits full user revocation on token reuse', async () => {
    const db = createInMemoryPrisma();
    const service = createServiceWithDb(db);

    const session1 = await service.register({
      name: 'Rotate User',
      email: 'rotate@flowforge.dev',
      password: 'Password123',
    });
    const session2 = await service.login({
      email: 'rotate@flowforge.dev',
      password: 'Password123',
    });

    const rotated = await service.refresh(session1.refreshToken);
    expect(rotated.refreshToken).not.toBe(session1.refreshToken);
    expect(rotated.user.id).toBe(session1.user.id);

    const oldRow = db.getSessions().find((s) => s.tokenHash === hashToken(session1.refreshToken));
    const newRow = db.getSessions().find((s) => s.tokenHash === hashToken(rotated.refreshToken));
    const otherActiveRow = db
      .getSessions()
      .find((s) => s.tokenHash === hashToken(session2.refreshToken));
    expect(oldRow?.revokedAt).not.toBeNull();
    expect(oldRow?.lastUsedAt).not.toBeNull();
    expect(newRow?.revokedAt).toBeNull();
    expect(otherActiveRow?.revokedAt).toBeNull();

    // Replay revoked token -> must throw 401 AND commit revocation for all active sessions of that user.
    await expect(service.refresh(session1.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });

    const allRevoked = db.getSessions().every((s) => s.revokedAt !== null);
    expect(allRevoked).toBe(true);
  });

  it('handles concurrent refresh races atomically by revoking active user sessions', async () => {
    const db = createInMemoryPrisma();
    const existing = await createServiceWithDb(db).register({
      name: 'Race User',
      email: 'race@flowforge.dev',
      password: 'Password123',
    });

    // Simulate a transaction client where findUnique sees an active session,
    // but conditional updateMany returns count: 0 because another worker rotated it first.
    const updateManyCalls: Array<unknown> = [];
    const createMock = vi.fn();
    const raceClient = {
      $transaction: async <T>(fn: (tx: unknown) => Promise<T>) => {
        const tx = {
          refreshSession: {
            findUnique: async () => ({
              ...db.getSessions()[0],
              user: existing.user,
            }),
            updateMany: async (args: {
              where: { id?: string; userId?: string };
              data: { revokedAt?: Date };
            }) => {
              updateManyCalls.push(args);
              if (args.where.id) {
                return { count: 0 };
              }
              return db.client.refreshSession.updateMany(args as never);
            },
            create: createMock,
          },
        };
        return fn(tx);
      },
    } as unknown as PrismaClient;

    const raceService = createAuthService({
      prisma: raceClient,
      getConfig: async () => TEST_CONFIG,
    });

    await expect(raceService.refresh(existing.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });
    expect(createMock).not.toHaveBeenCalled();
    expect(updateManyCalls).toHaveLength(2);
    expect(db.getSessions()[0]?.revokedAt).not.toBeNull();
  });

  it('rejects empty, whitespace-only, unknown, and expired refresh tokens including exact expiry boundary', async () => {
    const fixedNow = new Date('2026-12-15T18:00:00.000Z');
    const user: StoredUser = {
      id: randomUUID(),
      name: 'Expiry User',
      email: 'expiry@flowforge.dev',
      passwordHash: '$argon2id$placeholder',
      avatarUrl: null,
      createdAt: fixedNow,
      updatedAt: fixedNow,
    };
    const expiredRaw = 'expired-refresh-token-value-1234567890';
    const boundaryRaw = 'boundary-refresh-token-value-1234567890';
    const pastSession: StoredRefreshSession = {
      id: randomUUID(),
      userId: user.id,
      tokenHash: hashToken(expiredRaw),
      expiresAt: new Date(fixedNow.getTime() - 1000),
      revokedAt: null,
      createdAt: new Date(fixedNow.getTime() - 100_000),
      lastUsedAt: null,
    };
    const boundarySession: StoredRefreshSession = {
      id: randomUUID(),
      userId: user.id,
      tokenHash: hashToken(boundaryRaw),
      expiresAt: new Date(fixedNow.getTime()),
      revokedAt: null,
      createdAt: new Date(fixedNow.getTime() - 100_000),
      lastUsedAt: null,
    };

    const db = createInMemoryPrisma([user], [pastSession, boundarySession]);
    const txSpy = vi.spyOn(db.client, '$transaction');
    const service = createServiceWithDb(db, { now: () => fixedNow });

    await expect(service.refresh(undefined)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(service.refresh('')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(service.refresh('   ')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    expect(txSpy).not.toHaveBeenCalled();

    await expect(service.refresh('unknown-refresh-token')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(service.refresh(expiredRaw)).rejects.toMatchObject({
      statusCode: 401,
      code: 'REFRESH_TOKEN_EXPIRED',
    });
    await expect(service.refresh(boundaryRaw)).rejects.toMatchObject({
      statusCode: 401,
      code: 'REFRESH_TOKEN_EXPIRED',
    });

    expect(db.getSessions()[0]?.revokedAt).toEqual(fixedNow);
    expect(db.getSessions()[1]?.revokedAt).toEqual(fixedNow);
  });

  it('revokes only the matching session on logout and stays idempotent', async () => {
    const db = createInMemoryPrisma();
    const service = createServiceWithDb(db);

    const browserSession = await service.register({
      name: 'Multi Device User',
      email: 'multi@flowforge.dev',
      password: 'Password123',
    });
    const mobileSession = await service.login({
      email: 'multi@flowforge.dev',
      password: 'Password123',
    });

    await expect(service.logout(browserSession.refreshToken)).resolves.toEqual({ revoked: true });
    await expect(service.logout(browserSession.refreshToken)).resolves.toEqual({ revoked: false });
    await expect(service.logout(undefined)).resolves.toEqual({ revoked: false });

    const browserRow = db
      .getSessions()
      .find((s) => s.tokenHash === hashToken(browserSession.refreshToken));
    const mobileRow = db
      .getSessions()
      .find((s) => s.tokenHash === hashToken(mobileSession.refreshToken));

    expect(browserRow?.revokedAt).not.toBeNull();
    expect(mobileRow?.revokedAt).toBeNull();

    // Remaining active session still rotates cleanly.
    const refreshedMobile = await service.refresh(mobileSession.refreshToken);
    expect(refreshedMobile.user.id).toBe(mobileSession.user.id);
  });
});
