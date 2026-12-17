import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import {
  AUTH_COOKIE_PATH,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from '../../src/shared/security/cookies.js';
import { hashToken } from '../../src/shared/security/tokens.js';
import {
  assertConnectedToTestDatabase,
  createScopedTestTracker,
  disconnectTestDatabase,
  testPrisma,
} from './helpers/test-db.js';
import { INTEGRATION_TEST_CLIENT_URL } from './setup.js';

function getSetCookies(response: request.Response): string[] {
  const header = response.headers['set-cookie'];
  return Array.isArray(header) ? header : header ? [header] : [];
}

function findCookieHeader(cookies: string[], name: string): string | undefined {
  return cookies.find((cookie) => cookie.startsWith(`${name}=`));
}

function requireCookieHeader(cookies: string[], name: string): string {
  const header = findCookieHeader(cookies, name);
  expect(header, `Expected Set-Cookie header for "${name}"`).toBeDefined();
  return header as string;
}

function extractCookiePair(cookieHeader: string): string {
  return cookieHeader.split(';')[0] ?? '';
}

function extractCookieValue(cookieHeader: string, name: string): string {
  const pair = extractCookiePair(cookieHeader);
  const rawValue = pair.slice(name.length + 1);
  return decodeURIComponent(rawValue);
}

describe('Auth & Users HTTP Routes (Real App + PostgreSQL Integration)', () => {
  const app = createApp();
  const tracker = createScopedTestTracker();

  beforeAll(async () => {
    await assertConnectedToTestDatabase();
  });

  afterEach(async () => {
    await tracker.cleanup();
  });

  afterAll(async () => {
    await disconnectTestDatabase();
  });

  it('reports healthy PostgreSQL connectivity on GET /api/v1/health', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.data?.status).toBe('ok');
    expect(res.body.data?.database).toBe('connected');
    expect(res.body.meta?.requestId).toBeTruthy();
  });

  it('completes full HTTP auth lifecycle (csrf -> register -> /users/me -> login -> refresh -> logout) against PostgreSQL', async () => {
    const agent = request.agent(app);
    const email = tracker.createUniqueEmail('http-lifecycle');

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    expect(csrfRes.status).toBe(200);
    expect(csrfRes.headers['cache-control']).toBe('no-store');
    const initialCsrf = csrfRes.body.data?.csrfToken as string;
    expect(typeof initialCsrf).toBe('string');

    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', initialCsrf)
      .send({
        name: '  HTTP Lifecycle User  ',
        email: `  ${email.toUpperCase()} `,
        password: 'Password123',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.headers['cache-control']).toBe('no-store');
    expect(regRes.body.data?.user).toMatchObject({
      name: 'HTTP Lifecycle User',
      email,
    });
    expect(regRes.body.data).not.toHaveProperty('refreshToken');
    expect(regRes.body.data?.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(regRes.body)).not.toContain('Password123');

    const userId = regRes.body.data.user.id as string;
    tracker.trackUserId(userId);

    const regCookies = getSetCookies(regRes);
    const regRefreshCookie = requireCookieHeader(regCookies, REFRESH_COOKIE_NAME);
    const regCsrfCookie = requireCookieHeader(regCookies, CSRF_COOKIE_NAME);
    expect(regRefreshCookie).toContain('HttpOnly');
    expect(regRefreshCookie).toContain(`Path=${AUTH_COOKIE_PATH}`);
    expect(regCsrfCookie).toContain('HttpOnly');
    expect(regCsrfCookie).toContain(`Path=${AUTH_COOKIE_PATH}`);

    const accessToken = regRes.body.data.accessToken as string;
    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.headers['cache-control']).toBe('no-store');
    expect(meRes.body.data?.user).toMatchObject({
      id: userId,
      name: 'HTTP Lifecycle User',
      email,
      avatarUrl: null,
    });
    expect(meRes.body.data?.user).not.toHaveProperty('passwordHash');

    // Duplicate registration hits real PostgreSQL unique constraint and returns 409.
    const dupRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({
        name: 'Duplicate User',
        email,
        password: 'Password123',
      });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error?.code).toBe('CONFLICT');

    // Login persists a second session for the same user.
    const loginRes = await agent
      .post('/api/v1/auth/login')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', regRes.body.data.csrfToken as string)
      .send({ email, password: 'Password123' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data?.user).not.toHaveProperty('passwordHash');
    expect(loginRes.body.data).not.toHaveProperty('refreshToken');

    const loginRefreshToken = extractCookieValue(
      requireCookieHeader(getSetCookies(loginRes), REFRESH_COOKIE_NAME),
      REFRESH_COOKIE_NAME,
    );
    const csrfAfterLogin = loginRes.body.data.csrfToken as string;

    // Refresh rotates the login session cookie in PostgreSQL.
    const refreshRes = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', csrfAfterLogin);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.headers['cache-control']).toBe('no-store');
    const rotatedRefreshToken = extractCookieValue(
      requireCookieHeader(getSetCookies(refreshRes), REFRESH_COOKIE_NAME),
      REFRESH_COOKIE_NAME,
    );
    expect(rotatedRefreshToken).not.toBe(loginRefreshToken);

    const oldLoginRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(loginRefreshToken) },
    });
    const newRotatedRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(rotatedRefreshToken) },
    });
    expect(oldLoginRow?.revokedAt).not.toBeNull();
    expect(oldLoginRow?.lastUsedAt).not.toBeNull();
    expect(newRotatedRow?.revokedAt).toBeNull();

    // Logout revokes only the active agent session and clears cookies.
    const logoutRes = await agent
      .post('/api/v1/auth/logout')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', refreshRes.body.data.csrfToken as string);
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.data).toEqual({ revoked: true });
    expect(requireCookieHeader(getSetCookies(logoutRes), REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );

    const rotatedRowAfterLogout = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(rotatedRefreshToken) },
    });
    expect(rotatedRowAfterLogout?.revokedAt).not.toBeNull();

    // First registered session from the earlier cookie was not touched by logout of the second session.
    const regRefreshToken = extractCookieValue(regRefreshCookie, REFRESH_COOKIE_NAME);
    const firstSessionRow = await testPrisma.refreshSession.findUnique({
      where: { tokenHash: hashToken(regRefreshToken) },
    });
    expect(firstSessionRow?.revokedAt).toBeNull();
  });

  it('rejects /api/v1/users/me with 401 when unauthenticated or when user was deleted from PostgreSQL', async () => {
    const unauthRes = await request(app).get('/api/v1/users/me');
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.error?.code).toBe('UNAUTHORIZED');

    const agent = request.agent(app);
    const email = tracker.createUniqueEmail('http-deleted');
    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken as string)
      .send({ name: 'Soon Deleted', email, password: 'Password123' });

    const userId = regRes.body.data.user.id as string;
    const accessToken = regRes.body.data.accessToken as string;
    tracker.trackUserId(userId);

    await testPrisma.user.delete({ where: { id: userId } });

    const meAfterDelete = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meAfterDelete.status).toBe(401);
    expect(meAfterDelete.body.error?.code).toBe('UNAUTHORIZED');
  });

  it('preserves cookies on 403 CSRF/Origin rejections and revokes all user sessions on HTTP reuse', async () => {
    const agent = request.agent(app);
    const email = tracker.createUniqueEmail('http-reuse');

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken as string)
      .send({ name: 'Reuse HTTP User', email, password: 'Password123' });

    const userId = regRes.body.data.user.id as string;
    tracker.trackUserId(userId);

    const regCookies = getSetCookies(regRes);
    const oldRefreshPair = extractCookiePair(requireCookieHeader(regCookies, REFRESH_COOKIE_NAME));
    const oldCsrfPair = extractCookiePair(requireCookieHeader(regCookies, CSRF_COOKIE_NAME));
    const csrfAfterReg = regRes.body.data.csrfToken as string;

    // 403 Origin error must not clear cookies or revoke DB session.
    const badOriginRes = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', 'https://evil.example.com')
      .set('X-CSRF-Token', csrfAfterReg);
    expect(badOriginRes.status).toBe(403);
    expect(badOriginRes.body.error?.code).toBe('FORBIDDEN_ORIGIN');
    expect(getSetCookies(badOriginRes)).toHaveLength(0);

    // 403 CSRF error must not clear cookies or revoke DB session.
    const badCsrfRes = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', 'invalid-csrf-token');
    expect(badCsrfRes.status).toBe(403);
    expect(badCsrfRes.body.error?.code).toBe('CSRF_TOKEN_INVALID');
    expect(getSetCookies(badCsrfRes)).toHaveLength(0);

    // Valid rotation via agent.
    const rotateRes = await agent
      .post('/api/v1/auth/refresh')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', csrfAfterReg);
    expect(rotateRes.status).toBe(200);

    // Replay the pre-rotation refresh cookie -> 401 SESSION_REVOKED, clears cookies, revokes successor in DB.
    const replayRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('Cookie', [oldRefreshPair, oldCsrfPair])
      .set('X-CSRF-Token', csrfAfterReg);

    expect(replayRes.status).toBe(401);
    expect(replayRes.body.error?.code).toBe('SESSION_REVOKED');
    expect(requireCookieHeader(getSetCookies(replayRes), REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );
    expect(requireCookieHeader(getSetCookies(replayRes), CSRF_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );

    const activeCount = await testPrisma.refreshSession.count({
      where: { userId, revokedAt: null },
    });
    expect(activeCount).toBe(0);
  });

  it('handles concurrent HTTP POST /api/v1/auth/refresh requests safely and revokes the raced chain', async () => {
    const agent = request.agent(app);
    const email = tracker.createUniqueEmail('http-concurrent');

    const csrfRes = await agent.get('/api/v1/auth/csrf');
    const regRes = await agent
      .post('/api/v1/auth/register')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('X-CSRF-Token', csrfRes.body.data.csrfToken as string)
      .send({ name: 'Concurrent HTTP User', email, password: 'Password123' });

    expect(regRes.status).toBe(201);
    const userId = regRes.body.data.user.id as string;
    tracker.trackUserId(userId);

    const regCookies = getSetCookies(regRes);
    const refreshPair = extractCookiePair(requireCookieHeader(regCookies, REFRESH_COOKIE_NAME));
    const csrfPair = extractCookiePair(requireCookieHeader(regCookies, CSRF_COOKIE_NAME));
    const csrfToken = regRes.body.data.csrfToken as string;

    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/v1/auth/refresh')
        .set('Origin', INTEGRATION_TEST_CLIENT_URL)
        .set('Cookie', [refreshPair, csrfPair])
        .set('X-CSRF-Token', csrfToken),
      request(app)
        .post('/api/v1/auth/refresh')
        .set('Origin', INTEGRATION_TEST_CLIENT_URL)
        .set('Cookie', [refreshPair, csrfPair])
        .set('X-CSRF-Token', csrfToken),
    ]);

    const responses = [resA, resB];
    const winners = responses.filter((res) => res.status === 200);
    const losers = responses.filter((res) => res.status === 401);

    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);

    const winner = winners[0];
    const loser = losers[0];
    expect(winner).toBeDefined();
    expect(loser).toBeDefined();
    if (!winner || !loser) {
      throw new Error('Expected one 200 winner and one 401 loser from concurrent refresh.');
    }

    expect(loser.body.error?.code).toBe('SESSION_REVOKED');
    expect(requireCookieHeader(getSetCookies(loser), REFRESH_COOKIE_NAME)).toContain(
      'Expires=Thu, 01 Jan 1970',
    );

    const allSessions = await testPrisma.refreshSession.findMany({
      where: { userId },
    });
    expect(allSessions).toHaveLength(2);
    expect(allSessions.every((session) => session.revokedAt !== null)).toBe(true);

    // Winner's newly issued refresh cookie is also revoked due to concurrent reuse detection.
    const winnerCookies = getSetCookies(winner);
    const winnerRefreshPair = extractCookiePair(
      requireCookieHeader(winnerCookies, REFRESH_COOKIE_NAME),
    );
    const winnerCsrfPair = extractCookiePair(requireCookieHeader(winnerCookies, CSRF_COOKIE_NAME));
    const winnerCsrfToken = winner.body.data.csrfToken as string;

    const followUp = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', INTEGRATION_TEST_CLIENT_URL)
      .set('Cookie', [winnerRefreshPair, winnerCsrfPair])
      .set('X-CSRF-Token', winnerCsrfToken);

    expect(followUp.status).toBe(401);
    expect(followUp.body.error?.code).toBe('SESSION_REVOKED');
  });
});
