import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createAuthService } from '../../src/modules/auth/auth.service.js';
import type { AuthRuntimeConfig } from '../../src/modules/auth/auth.types.js';
import { createUsersService } from '../../src/modules/users/users.service.js';
import { ConflictError, UnauthorizedError } from '../../src/shared/errors/app-error.js';
import { verifyDoubleSubmitCsrf } from '../../src/shared/security/csrf.js';
import { verifyAccessToken } from '../../src/shared/security/jwt.js';
import { verifyPassword } from '../../src/shared/security/password.js';
import { hashToken } from '../../src/shared/security/tokens.js';
import {
  assertConnectedToTestDatabase,
  createScopedTestTracker,
  disconnectTestDatabase,
  testPrisma,
} from './helpers/test-db.js';
import { INTEGRATION_TEST_JWT_SECRET } from './setup.js';

const TEST_AUTH_CONFIG: AuthRuntimeConfig = {
  JWT_ACCESS_SECRET: INTEGRATION_TEST_JWT_SECRET,
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: 30,
};

function createTestAuthService(
  overrides: {
    now?: () => Date;
    signAccessToken?: Parameters<typeof createAuthService>[0] extends infer D
      ? D extends { signAccessToken?: infer S }
        ? S
        : never
      : never;
  } = {},
) {
  return createAuthService({
    prisma: testPrisma,
    getConfig: async () => TEST_AUTH_CONFIG,
    ...overrides,
  });
}

describe('Auth & Users Services (PostgreSQL Integration)', () => {
  const tracker = createScopedTestTracker();
  const authService = createTestAuthService();
  const usersService = createUsersService({ prisma: testPrisma });

  beforeAll(async () => {
    await assertConnectedToTestDatabase();
  });

  afterEach(async () => {
    await tracker.cleanup();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it('registers a user, persists normalized User and hashed RefreshSession, and omits passwordHash', async () => {
    const baseEmail = tracker.createUniqueEmail('reg');
    const mixedCaseEmail = `  ${baseEmail.toUpperCase()}  `;

    const result = await authService.register({
      name: '  Integration User  ',
      email: mixedCaseEmail,
      password: 'Password123',
    });
    tracker.trackUserId(result.user.id);

    expect(result.user.email).toBe(baseEmail);
    expect(result.user.name).toBe('Integration User');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(result.user)).not.toContain('passwordHash');
    expect(result.expiresIn).toBe(900);

    const verifiedJwt = await verifyAccessToken(result.accessToken, INTEGRATION_TEST_JWT_SECRET);
    expect(verifiedJwt.userId).toBe(result.user.id);
    expect(
      verifyDoubleSubmitCsrf(result.csrfToken, result.csrfToken, INTEGRATION_TEST_JWT_SECRET),
    ).toBe(true);

    const storedUser = await testPrisma.user.findUnique({
      where: { id: result.user.id },
    });
    expect(storedUser).not.toBeNull();
    expect(storedUser?.email).toBe(baseEmail);
    expect(storedUser?.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(storedUser?.passwordHash).not.toContain('Password123');
    expect(await verifyPassword(storedUser?.passwordHash, 'Password123')).toBe(true);

    const storedSessions = await testPrisma.refreshSession.findMany({
      where: { userId: result.user.id },
    });
    expect(storedSessions).toHaveLength(1);
    expect(storedSessions[0]?.tokenHash).toBe(hashToken(result.refreshToken));
    expect(storedSessions[0]?.tokenHash).not.toBe(result.refreshToken);
    expect(storedSessions[0]?.revokedAt).toBeNull();
    expect(storedSessions[0]?.lastUsedAt).toBeNull();
  });

  it('enforces duplicate email conflict (409) and PostgreSQL normalized-email check constraint', async () => {
    const email = tracker.createUniqueEmail('dup');
    const created = await authService.register({
      name: 'Original Owner',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(created.user.id);

    const duplicateError = await authService
      .register({
        name: 'Duplicate Attempt',
        email: `  ${email.toUpperCase()} `,
        password: 'Password123',
      })
      .catch((error: unknown) => error);

    expect(duplicateError).toBeInstanceOf(ConflictError);
    expect((duplicateError as ConflictError).statusCode).toBe(409);

    const userCount = await testPrisma.user.count({ where: { email } });
    const sessionCount = await testPrisma.refreshSession.count({
      where: { userId: created.user.id },
    });
    expect(userCount).toBe(1);
    expect(sessionCount).toBe(1);

    // Direct unnormalized write must be rejected by PostgreSQL CHECK constraint users_email_normalized_check.
    const rawUnnormalizedEmail = `Unnormalized-${randomUUID()}@Test.Local`;
    let unexpectedCreatedId: string | undefined;
    await expect(
      testPrisma.user
        .create({
          data: {
            name: 'Raw Constraint Test',
            email: rawUnnormalizedEmail,
            passwordHash: '$argon2id$placeholder',
          },
        })
        .then((row) => {
          unexpectedCreatedId = row.id;
          tracker.trackUserId(row.id);
          return row;
        }),
    ).rejects.toThrow();
    expect(unexpectedCreatedId).toBeUndefined();
  });

  it('logs in valid users with new RefreshSession and rejects invalid credentials safely', async () => {
    const email = tracker.createUniqueEmail('login');
    const reg = await authService.register({
      name: 'Login User',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(reg.user.id);

    const loginResult = await authService.login({
      email: ` ${email.toUpperCase()} `,
      password: 'Password123',
    });

    expect(loginResult.user.id).toBe(reg.user.id);
    expect(loginResult.user).not.toHaveProperty('passwordHash');
    expect(loginResult.refreshToken).not.toBe(reg.refreshToken);

    await expect(authService.login({ email, password: 'WrongPassword1' })).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });

    await expect(
      authService.login({
        email: tracker.createUniqueEmail('missing'),
        password: 'Password123',
      }),
    ).rejects.toMatchObject({ statusCode: 401, code: 'INVALID_CREDENTIALS' });

    const sessions = await testPrisma.refreshSession.findMany({
      where: { userId: reg.user.id },
    });
    expect(sessions).toHaveLength(2);
    expect(sessions.every((session) => session.revokedAt === null)).toBe(true);
  });

  it('rotates refresh session, revokes old row, and revokes all user sessions on token reuse', async () => {
    const targetEmail = tracker.createUniqueEmail('reuse-target');
    const unrelatedEmail = tracker.createUniqueEmail('reuse-other');

    const device1 = await authService.register({
      name: 'Target User',
      email: targetEmail,
      password: 'Password123',
    });
    tracker.trackUserId(device1.user.id);

    const device2 = await authService.login({
      email: targetEmail,
      password: 'Password123',
    });

    const unrelated = await authService.register({
      name: 'Unrelated User',
      email: unrelatedEmail,
      password: 'Password123',
    });
    tracker.trackUserId(unrelated.user.id);

    const rotated = await authService.refresh(device1.refreshToken);
    expect(rotated.refreshToken).not.toBe(device1.refreshToken);
    expect(rotated.user).not.toHaveProperty('passwordHash');

    const oldRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(device1.refreshToken) },
    });
    const successorRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(rotated.refreshToken) },
    });
    const device2Row = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(device2.refreshToken) },
    });

    expect(oldRow?.revokedAt).not.toBeNull();
    expect(oldRow?.lastUsedAt).not.toBeNull();
    expect(successorRow?.revokedAt).toBeNull();
    expect(device2Row?.revokedAt).toBeNull();

    // Replay revoked token -> must throw 401 SESSION_REVOKED and revoke ALL active sessions for that user.
    await expect(authService.refresh(device1.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });

    const targetSessions = await testPrisma.refreshSession.findMany({
      where: { userId: device1.user.id },
    });
    expect(targetSessions).toHaveLength(3);
    expect(targetSessions.every((session) => session.revokedAt !== null)).toBe(true);

    // Unrelated user's active session must remain untouched.
    const unrelatedSessions = await testPrisma.refreshSession.findMany({
      where: { userId: unrelated.user.id },
    });
    expect(unrelatedSessions).toHaveLength(1);
    expect(unrelatedSessions[0]?.revokedAt).toBeNull();
  });

  it('revokes only the target session on logout and keeps sibling sessions active', async () => {
    const email = tracker.createUniqueEmail('logout');
    const browserSession = await authService.register({
      name: 'Multi Device User',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(browserSession.user.id);

    const mobileSession = await authService.login({
      email,
      password: 'Password123',
    });

    await expect(authService.logout(browserSession.refreshToken)).resolves.toEqual({
      revoked: true,
    });
    await expect(authService.logout(browserSession.refreshToken)).resolves.toEqual({
      revoked: false,
    });
    await expect(authService.logout(undefined)).resolves.toEqual({ revoked: false });

    const browserRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(browserSession.refreshToken) },
    });
    const mobileRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(mobileSession.refreshToken) },
    });

    expect(browserRow?.revokedAt).not.toBeNull();
    expect(mobileRow?.revokedAt).toBeNull();

    // Sibling session continues to rotate normally.
    const refreshedMobile = await authService.refresh(mobileSession.refreshToken);
    expect(refreshedMobile.user.id).toBe(browserSession.user.id);
  });

  it('persists revocation for expired refresh tokens (including exact boundary) and escalates replay', async () => {
    const email = tracker.createUniqueEmail('expired');
    const fixedNow = new Date('2026-12-17T12:00:00.000Z');
    const clockService = createTestAuthService({ now: () => fixedNow });

    const active = await clockService.register({
      name: 'Expiry User',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(active.user.id);

    const pastRaw = `expired-past-${randomUUID()}`;
    const boundaryRaw = `expired-boundary-${randomUUID()}`;

    await testPrisma.refreshSession.createMany({
      data: [
        {
          userId: active.user.id,
          tokenHash: hashToken(pastRaw),
          expiresAt: new Date(fixedNow.getTime() - 1000),
        },
        {
          userId: active.user.id,
          tokenHash: hashToken(boundaryRaw),
          expiresAt: new Date(fixedNow.getTime()),
        },
      ],
    });

    await expect(clockService.refresh(pastRaw)).rejects.toMatchObject({
      statusCode: 401,
      code: 'REFRESH_TOKEN_EXPIRED',
    });
    await expect(clockService.refresh(boundaryRaw)).rejects.toMatchObject({
      statusCode: 401,
      code: 'REFRESH_TOKEN_EXPIRED',
    });

    const pastRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(pastRaw) },
    });
    const boundaryRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(boundaryRaw) },
    });
    const activeRowBeforeReplay = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(active.refreshToken) },
    });

    expect(pastRow?.revokedAt).toEqual(fixedNow);
    expect(boundaryRow?.revokedAt).toEqual(fixedNow);
    expect(activeRowBeforeReplay?.revokedAt).toBeNull();

    // Presenting an already-revoked expired token triggers reuse revocation across active sessions.
    await expect(clockService.refresh(pastRaw)).rejects.toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });
    const activeRowAfterReplay = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(active.refreshToken) },
    });
    expect(activeRowAfterReplay?.revokedAt).toEqual(fixedNow);
  });

  it('handles missing users, cascade deletion, and unknown/malformed refresh tokens safely', async () => {
    await expect(authService.refresh(undefined)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(authService.refresh('   ')).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(authService.refresh(`unknown-${randomUUID()}`)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(usersService.getCurrentUser(randomUUID())).rejects.toBeInstanceOf(
      UnauthorizedError,
    );

    const email = tracker.createUniqueEmail('deleted-user');
    const reg = await authService.register({
      name: 'Deleted User',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(reg.user.id);

    // Deleting user cascades to refresh_sessions via FK constraint.
    await testPrisma.user.delete({ where: { id: reg.user.id } });

    const remainingSessions = await testPrisma.refreshSession.count({
      where: { userId: reg.user.id },
    });
    expect(remainingSessions).toBe(0);

    await expect(authService.refresh(reg.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(usersService.getCurrentUser(reg.user.id)).rejects.toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  });

  it('rolls back PostgreSQL transactions cleanly when token signing fails on register, login, or refresh', async () => {
    const ghostEmail = tracker.createUniqueEmail('rollback-ghost');
    const existingEmail = tracker.createUniqueEmail('rollback-existing');

    const existing = await authService.register({
      name: 'Rollback User',
      email: existingEmail,
      password: 'Password123',
    });
    tracker.trackUserId(existing.user.id);

    const failingJwtService = createTestAuthService({
      signAccessToken: vi.fn().mockRejectedValue(new Error('Simulated JWT signing failure')),
    });

    await expect(
      failingJwtService.register({
        name: 'Ghost User',
        email: ghostEmail,
        password: 'Password123',
      }),
    ).rejects.toThrow('Simulated JWT signing failure');

    expect(await testPrisma.user.findUnique({ where: { email: ghostEmail } })).toBeNull();

    await expect(
      failingJwtService.login({
        email: existingEmail,
        password: 'Password123',
      }),
    ).rejects.toThrow('Simulated JWT signing failure');

    await expect(failingJwtService.refresh(existing.refreshToken)).rejects.toThrow(
      'Simulated JWT signing failure',
    );

    const sessions = await testPrisma.refreshSession.findMany({
      where: { userId: existing.user.id },
    });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.tokenHash).toBe(hashToken(existing.refreshToken));
    expect(sessions[0]?.revokedAt).toBeNull();
    expect(sessions[0]?.lastUsedAt).toBeNull();
  });

  it('serializes concurrent refresh requests in PostgreSQL, prevents dual rotation, and revokes successor on race', async () => {
    const email = tracker.createUniqueEmail('concurrent');
    const initial = await authService.register({
      name: 'Concurrent User',
      email,
      password: 'Password123',
    });
    tracker.trackUserId(initial.user.id);

    const outcomes = await Promise.allSettled([
      authService.refresh(initial.refreshToken),
      authService.refresh(initial.refreshToken),
    ]);

    const fulfilled = outcomes.filter(
      (
        outcome,
      ): outcome is PromiseFulfilledResult<Awaited<ReturnType<typeof authService.refresh>>> =>
        outcome.status === 'fulfilled',
    );
    const rejected = outcomes.filter(
      (outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected',
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]?.reason).toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });

    const winnerResult = fulfilled[0]!.value;
    expect(winnerResult.refreshToken).not.toBe(initial.refreshToken);

    const userSessions = await testPrisma.refreshSession.findMany({
      where: { userId: initial.user.id },
      orderBy: { createdAt: 'asc' },
    });

    // Only one successor session was created, and the losing concurrent request revoked it.
    expect(userSessions).toHaveLength(2);
    expect(userSessions.every((session) => session.revokedAt !== null)).toBe(true);

    const originalRow = userSessions.find(
      (session) => session.tokenHash === hashToken(initial.refreshToken),
    );
    expect(originalRow?.lastUsedAt).not.toBeNull();

    // Subsequent use of the winner's token must fail because the race revoked the active chain.
    await expect(authService.refresh(winnerResult.refreshToken)).rejects.toMatchObject({
      statusCode: 401,
      code: 'SESSION_REVOKED',
    });
  });
});
