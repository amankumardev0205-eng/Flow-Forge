import type { Request, Response } from 'express';
import { SignJWT } from 'jose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAuthenticateMiddleware } from '../src/middleware/authenticate.js';
import { UnauthorizedError } from '../src/shared/errors/app-error.js';
import {
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
  signAccessToken,
} from '../src/shared/security/jwt.js';

const TEST_SECRET = 'flowforge-auth-middleware-secret-32-chars-min';
const OTHER_SECRET = 'wrong-auth-middleware-secret-32-chars-minimum';
const VALID_USER_ID = 'e80f8489-f209-468f-b225-24a129b234dd';

function createMockRequest(options: {
  authorization?: string;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  auth?: { userId: string };
}): Request {
  return {
    header: vi.fn((name: string) =>
      name.toLowerCase() === 'authorization' ? options.authorization : undefined,
    ),
    query: options.query ?? {},
    body: options.body ?? {},
    ...(options.auth ? { auth: options.auth } : {}),
  } as unknown as Request;
}

describe('authenticate middleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock('../src/config/lazy-env.js');
    vi.resetModules();
  });

  it('rejects missing, malformed, or non-Bearer Authorization headers with UnauthorizedError', async () => {
    const middleware = createAuthenticateMiddleware(TEST_SECRET);

    for (const authValue of [
      undefined,
      '',
      '   ',
      'Basic dXNlcjpwYXNz',
      'Bearer',
      'Bearer   ',
      'Bearer token-one token-two',
      'raw-token-only',
    ]) {
      const req = createMockRequest({
        authorization: authValue,
        auth: { userId: 'should-be-cleared' },
      });
      const next = vi.fn();

      await middleware(req, {} as Response, next);

      expect(req.auth).toBeUndefined();
      const err = next.mock.calls[0]?.[0];
      expect(err).toBeInstanceOf(UnauthorizedError);
      expect((err as UnauthorizedError).statusCode).toBe(401);
    }
  });

  it('never accepts access tokens supplied via query parameters or request body', async () => {
    const middleware = createAuthenticateMiddleware(TEST_SECRET);
    const { token } = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });

    const req = createMockRequest({
      query: { token, accessToken: token },
      body: { token, accessToken: token },
    });
    const next = vi.fn();

    await middleware(req, {} as Response, next);

    expect(req.auth).toBeUndefined();
    expect(next.mock.calls[0]?.[0]).toBeInstanceOf(UnauthorizedError);
  });

  it('rejects invalid or expired JWTs without leaking token material in errors or logs', async () => {
    const middleware = createAuthenticateMiddleware(TEST_SECRET);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { token: wrongSecretToken } = await signAccessToken(VALID_USER_ID, {
      secret: OTHER_SECRET,
    });

    const now = Math.floor(Date.now() / 1000);
    const expiredToken = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(VALID_USER_ID)
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt(now - 120)
      .setExpirationTime(now - 10)
      .sign(new TextEncoder().encode(TEST_SECRET));

    for (const badToken of ['invalid.jwt.token', wrongSecretToken, expiredToken]) {
      const req = createMockRequest({ authorization: `Bearer ${badToken}` });
      const next = vi.fn();

      await middleware(req, {} as Response, next);

      expect(req.auth).toBeUndefined();
      const err = next.mock.calls[0]?.[0] as UnauthorizedError;
      expect(err).toBeInstanceOf(UnauthorizedError);
      expect(err.message).not.toContain(badToken);
      expect(err.message).not.toContain(TEST_SECRET);
    }

    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('populates req.auth with userId for valid Bearer tokens without logging', async () => {
    const middleware = createAuthenticateMiddleware(TEST_SECRET);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { token } = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });

    const req = createMockRequest({ authorization: `Bearer ${token}` });
    const next = vi.fn();

    await middleware(req, {} as Response, next);

    expect(req.auth).toEqual({ userId: VALID_USER_ID });
    expect(next).toHaveBeenCalledWith();
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('forwards configuration and lazy-env failures via next(error) rather than mapping to 401', async () => {
    const shortSecretMiddleware = createAuthenticateMiddleware('too-short');
    const { token } = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });
    const req1 = createMockRequest({ authorization: `Bearer ${token}` });
    const next1 = vi.fn();

    await shortSecretMiddleware(req1, {} as Response, next1);

    expect(req1.auth).toBeUndefined();
    const err1 = next1.mock.calls[0]?.[0];
    expect(err1).toBeInstanceOf(Error);
    expect(err1).not.toBeInstanceOf(UnauthorizedError);
    expect((err1 as Error).message).not.toContain('too-short');

    vi.resetModules();
    const envFailure = new Error('Missing JWT_ACCESS_SECRET');
    vi.doMock('../src/config/lazy-env.js', () => ({
      getLazyEnv: vi.fn().mockRejectedValue(envFailure),
    }));
    const { createAuthenticateMiddleware: createFreshAuthMiddleware } =
      await import('../src/middleware/authenticate.js');
    const lazyMiddleware = createFreshAuthMiddleware();
    const req2 = createMockRequest({ authorization: `Bearer ${token}` });
    const next2 = vi.fn();

    await lazyMiddleware(req2, {} as Response, next2);

    expect(req2.auth).toBeUndefined();
    expect(next2).toHaveBeenCalledWith(envFailure);
    expect(next2.mock.calls[0]?.[0]).not.toBeInstanceOf(UnauthorizedError);
  });
});
