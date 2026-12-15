import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createCorsOptions } from '../src/config/cors-options.js';
import { createRateLimiter } from '../src/middleware/rate-limit.js';
import { createVerifyCsrfMiddleware } from '../src/middleware/verify-csrf.js';
import { createVerifyOriginMiddleware } from '../src/middleware/verify-origin.js';
import { createAuthController } from '../src/modules/auth/auth.controller.js';
import { createAuthRouter } from '../src/modules/auth/auth.routes.js';
import type { LoginInput, RegisterInput } from '../src/modules/auth/auth.schema.js';
import type { AuthSessionResult } from '../src/modules/auth/auth.types.js';
import { ConflictError, UnauthorizedError } from '../src/shared/errors/app-error.js';
import {
  AUTH_COOKIE_PATH,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../src/shared/security/cookies.js';
import { generateCsrfToken } from '../src/shared/security/csrf.js';
import { signAccessToken } from '../src/shared/security/jwt.js';

const TEST_SECRET = 'flowforge-auth-routes-test-secret-32-chars-min';
const TEST_ORIGIN = 'http://localhost:5173';
const UNTRUSTED_ORIGIN = 'https://evil.example.com';
const VALID_USER_ID = 'e80f8489-f209-468f-b225-24a129b234dd';

function getSetCookies(response: request.Response): string[] {
  const header = response.headers['set-cookie'];
  return Array.isArray(header) ? header : header ? [header] : [];
}

function findCookieHeader(cookies: string[], name: string): string | undefined {
  return cookies.find((cookie) => cookie.startsWith(`${name}=`));
}

function createAuthTestApp(options?: { authMax?: number; refreshMax?: number }) {
  const now = new Date('2026-12-15T12:00:00.000Z');
  const registeredUsers = new Map<
    string,
    { id: string; name: string; email: string; password: string }
  >();
  const activeSessions = new Map<string, { userId: string; revoked: boolean }>();
  let tokenSeq = 0;

  async function buildSession(user: {
    id: string;
    name: string;
    email: string;
  }): Promise<AuthSessionResult> {
    tokenSeq += 1;
    const refreshToken = `refresh-token-value-${tokenSeq}`;
    activeSessions.set(refreshToken, { userId: user.id, revoked: false });
    const access = await signAccessToken(user.id, { secret: TEST_SECRET, expiresIn: '15m' });
    const csrfToken = generateCsrfToken(TEST_SECRET);

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: null,
        createdAt: now,
        updatedAt: now,
      },
      accessToken: access.token,
      expiresIn: access.expiresIn,
      refreshToken,
      csrfToken,
    };
  }

  const fakeAuthService = {
    async register(input: RegisterInput): Promise<AuthSessionResult> {
      const email = input.email.trim().toLowerCase();
      if (registeredUsers.has(email)) {
        throw new ConflictError('An account with this email already exists.');
      }
      const user = { id: VALID_USER_ID, name: input.name.trim(), email, password: input.password };
      registeredUsers.set(email, user);
      return buildSession(user);
    },

    async login(input: LoginInput): Promise<AuthSessionResult> {
      const email = input.email.trim().toLowerCase();
      const user = registeredUsers.get(email);
      if (!user || user.password !== input.password) {
        throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
      }
      return buildSession(user);
    },

    async refresh(rawRefreshToken: string | undefined): Promise<AuthSessionResult> {
      if (!rawRefreshToken) {
        throw new UnauthorizedError('Refresh session is missing.', 'INVALID_REFRESH_TOKEN');
      }
      const session = activeSessions.get(rawRefreshToken);
      if (!session) {
        throw new UnauthorizedError('Session is invalid.', 'INVALID_REFRESH_TOKEN');
      }
      if (session.revoked) {
        for (const entry of activeSessions.values()) {
          if (entry.userId === session.userId) {
            entry.revoked = true;
          }
        }
        throw new UnauthorizedError('Session has been revoked.', 'SESSION_REVOKED');
      }
      session.revoked = true;
      const user = [...registeredUsers.values()].find((u) => u.id === session.userId);
      if (!user) {
        throw new UnauthorizedError('Session is invalid.', 'INVALID_REFRESH_TOKEN');
      }
      return buildSession(user);
    },

    async logout(rawRefreshToken: string | undefined) {
      if (!rawRefreshToken) {
        return { revoked: false };
      }
      const session = activeSessions.get(rawRefreshToken);
      if (!session || session.revoked) {
        return { revoked: false };
      }
      session.revoked = true;
      return { revoked: true };
    },
  };

  const testConfig = {
    JWT_ACCESS_SECRET: TEST_SECRET,
    COOKIE_SECURE: false,
    COOKIE_SAME_SITE: 'lax' as const,
    REFRESH_TOKEN_TTL_DAYS: 30,
  };

  const controller = createAuthController({
    authService: fakeAuthService,
    getConfig: async () => testConfig,
  });

  const authLimiter = createRateLimiter({
    windowMs: 60_000,
    max: options?.authMax ?? 50,
    message: 'Too many authentication attempts. Please try again shortly.',
    skipInTest: options?.authMax === undefined,
  });
  const refreshLimiter = createRateLimiter({
    windowMs: 60_000,
    max: options?.refreshMax ?? 50,
    message: 'Too many session refresh requests. Please try again shortly.',
    skipInTest: options?.refreshMax === undefined,
  });

  const authRouter = createAuthRouter({
    controller,
    authLimiter,
    refreshLimiter,
    originMiddleware: createVerifyOriginMiddleware(TEST_ORIGIN),
    csrfMiddleware: createVerifyCsrfMiddleware(TEST_SECRET),
  });

  const app = createApp({
    authRouter,
    cors: createCorsOptions(TEST_ORIGIN),
    trustProxy: false,
  });

  return { app, activeSessions };
}

describe('Auth HTTP routes (/api/v1/auth/*)', () => {
  it('issues matching CSRF cookie and JSON token on GET /api/v1/auth/csrf without auth', async () => {
    const { app } = createAuthTestApp();
    const res = await request(app).get('/api/v1/auth/csrf');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.meta?.requestId).toBeTruthy();
    const csrfToken = res.body.data?.csrfToken as string;
    expect(typeof csrfToken).toBe('string');

    const cookies = getSetCookies(res);
    const csrfCookie = findCookieHeader(cookies, CSRF_COOKIE_NAME);
    expect(csrfCookie).toContain(`${CSRF_COOKIE_NAME}=${encodeURIComponent(csrfToken)}`);
    expect(csrfCookie).toContain('HttpOnly');
    expect(csrfCookie).toContain(`Path=${AUTH_COOKIE_PATH}`);
    expect(csrfCookie).toContain('SameSite=Lax');
  });

  it('registers, rejects invalid input/duplicates, sets HttpOnly cookies, and hides secrets', async () => {
    const { app } = createAuthTestApp();
    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const csrfToken = csrfRes.body.data.csrfToken as string;

    const badPayload = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ name: 'A', email: 'invalid', password: 'weak' });
    expect(badPayload.status).toBe(400);
    expect(badPayload.body.error?.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(badPayload.body.error?.details)).toBe(true);

    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: '  Aman Singh  ',
        email: '  Aman@FlowForge.Dev ',
        password: 'Password123',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.headers['cache-control']).toBe('no-store');
    expect(regRes.body.data?.user).toMatchObject({
      id: VALID_USER_ID,
      name: 'Aman Singh',
      email: 'aman@flowforge.dev',
    });
    expect(regRes.body.data?.accessToken).toBeTypeOf('string');
    expect(regRes.body.data?.expiresIn).toBe(900);
    expect(regRes.body.data?.csrfToken).toBeTypeOf('string');
    expect(regRes.body.data).not.toHaveProperty('refreshToken');
    expect(regRes.body.data?.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(regRes.body)).not.toContain('refresh-token-value-');
    expect(JSON.stringify(regRes.body)).not.toContain('Password123');

    const cookies = getSetCookies(regRes);
    const refreshCookie = findCookieHeader(cookies, REFRESH_COOKIE_NAME);
    const rotatedCsrfCookie = findCookieHeader(cookies, CSRF_COOKIE_NAME);
    expect(refreshCookie).toContain('HttpOnly');
    expect(refreshCookie).toContain(`Path=${AUTH_COOKIE_PATH}`);
    expect(rotatedCsrfCookie).toContain('HttpOnly');
    expect(rotatedCsrfCookie).toContain(`Path=${AUTH_COOKIE_PATH}`);

    const duplicate = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({
        name: 'Second',
        email: 'AMAN@flowforge.dev',
        password: 'Password123',
      });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error?.code).toBe('CONFLICT');
  });

  it('logs in valid users, rejects invalid credentials, and enforces Origin and CSRF guards', async () => {
    const { app } = createAuthTestApp();
    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const csrf1 = csrfRes.body.data.csrfToken as string;

    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf1)
      .send({ name: 'Test User', email: 'user@flowforge.dev', password: 'Password123' });
    const csrf2 = regRes.body.data.csrfToken as string;

    const badOrigin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', UNTRUSTED_ORIGIN)
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'user@flowforge.dev', password: 'Password123' });
    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error?.code).toBe('FORBIDDEN_ORIGIN');

    const badCsrf = await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', 'wrong-csrf-token')
      .send({ email: 'user@flowforge.dev', password: 'Password123' });
    expect(badCsrf.status).toBe(403);
    expect(badCsrf.body.error?.code).toBe('CSRF_TOKEN_INVALID');

    const badPass = await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'user@flowforge.dev', password: 'WrongPassword1' });
    expect(badPass.status).toBe(401);
    expect(badPass.body.error?.code).toBe('INVALID_CREDENTIALS');

    const loginRes = await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrf2)
      .send({ email: 'user@flowforge.dev', password: 'Password123' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.headers['cache-control']).toBe('no-store');
    expect(loginRes.body.data?.accessToken).toBeTypeOf('string');
    expect(loginRes.body.data).not.toHaveProperty('refreshToken');
    expect(loginRes.body.data?.user).not.toHaveProperty('passwordHash');
    expect(findCookieHeader(getSetCookies(loginRes), REFRESH_COOKIE_NAME)).toContain('HttpOnly');
  });

  it('rotates refresh session, detects reuse + clears cookies on 401, and preserves cookies on 403', async () => {
    const { app } = createAuthTestApp();
    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken as string)
      .send({ name: 'Rotate User', email: 'rotate@flowforge.dev', password: 'Password123' });

    const regCookies = getSetCookies(regRes);
    const oldRefreshCookie = findCookieHeader(regCookies, REFRESH_COOKIE_NAME)!;
    const regCsrfCookie = findCookieHeader(regCookies, CSRF_COOKIE_NAME)!;
    const csrfAfterReg = regRes.body.data.csrfToken as string;

    // 403 CSRF rejection must NOT clear the victim's cookies.
    const badCsrfRefresh = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', 'bad-csrf');
    expect(badCsrfRefresh.status).toBe(403);
    expect(getSetCookies(badCsrfRefresh)).toHaveLength(0);

    // Valid refresh rotates cookies and returns fresh access + CSRF tokens without refreshToken in JSON.
    const refreshRes = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfAfterReg);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.headers['cache-control']).toBe('no-store');
    expect(refreshRes.body.data?.accessToken).toBeTypeOf('string');
    expect(refreshRes.body.data).not.toHaveProperty('refreshToken');
    expect(refreshRes.body.data?.user).not.toHaveProperty('passwordHash');
    expect(findCookieHeader(getSetCookies(refreshRes), REFRESH_COOKIE_NAME)).not.toBe(
      oldRefreshCookie,
    );

    // Replaying the old refresh cookie with its CSRF pair fails with 401 SESSION_REVOKED and clears cookies.
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', [oldRefreshCookie.split(';')[0]!, regCsrfCookie.split(';')[0]!])
      .set('X-CSRF-Token', csrfAfterReg);

    expect(replayRes.status).toBe(401);
    expect(replayRes.headers['cache-control']).toBe('no-store');
    expect(replayRes.body.error?.code).toBe('SESSION_REVOKED');
    const clearedCookies = getSetCookies(replayRes);
    expect(findCookieHeader(clearedCookies, REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );
    expect(findCookieHeader(clearedCookies, CSRF_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );

    // Sending refreshToken only in JSON body without a cookie fails with 401 and clears cookies.
    const bodyOnlyRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', [regCsrfCookie.split(';')[0]!])
      .set('X-CSRF-Token', csrfAfterReg)
      .send({ refreshToken: 'refresh-token-value-2' });
    expect(bodyOnlyRefresh.status).toBe(401);
    expect(bodyOnlyRefresh.body.error?.code).toBe('INVALID_REFRESH_TOKEN');
    expect(findCookieHeader(getSetCookies(bodyOnlyRefresh), REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );
  });

  it('clears cookies and stays idempotent on POST /api/v1/auth/logout', async () => {
    const { app } = createAuthTestApp();
    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken as string)
      .send({ name: 'Logout User', email: 'logout@flowforge.dev', password: 'Password123' });
    const csrfToken = regRes.body.data.csrfToken as string;
    const regCookies = getSetCookies(regRes);
    const csrfCookiePair = findCookieHeader(regCookies, CSRF_COOKIE_NAME)!.split(';')[0]!;

    const logoutRes = await agent
      .post('/api/v1/auth/logout')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers['cache-control']).toBe('no-store');
    expect(logoutRes.body.data).toEqual({ revoked: true });
    expect(findCookieHeader(getSetCookies(logoutRes), REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );
    expect(findCookieHeader(getSetCookies(logoutRes), CSRF_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );

    // Repeat logout without active refresh cookie succeeds idempotently.
    const repeatLogout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', [csrfCookiePair])
      .set('X-CSRF-Token', csrfToken);
    expect(repeatLogout.status).toBe(200);
    expect(repeatLogout.headers['cache-control']).toBe('no-store');
    expect(repeatLogout.body.data).toEqual({ revoked: false });
  });

  it('enforces authentication and refresh rate limits with HTTP 429', async () => {
    const { app } = createAuthTestApp({ authMax: 2, refreshMax: 2 });
    const agent = request.agent(app);

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const csrfToken = csrfRes.body.data.csrfToken as string;

    await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'a@b.com', password: 'Password123' });
    await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'a@b.com', password: 'Password123' });

    const limitedLogin = await agent
      .post('/api/v1/auth/login')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken)
      .send({ email: 'a@b.com', password: 'Password123' });

    expect(limitedLogin.status).toBe(429);
    expect(limitedLogin.body.error?.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(limitedLogin.body.error?.requestId).toBeTruthy();

    await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken);
    await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken);

    const limitedRefresh = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', TEST_ORIGIN)
      .set('X-CSRF-Token', csrfToken);

    expect(limitedRefresh.status).toBe(429);
    expect(limitedRefresh.body.error?.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
