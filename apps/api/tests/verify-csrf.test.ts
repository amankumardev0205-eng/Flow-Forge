import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CSRF_HEADER_NAME, createVerifyCsrfMiddleware } from '../src/middleware/verify-csrf.js';
import { ForbiddenError } from '../src/shared/errors/app-error.js';
import { CSRF_COOKIE_NAME } from '../src/shared/security/cookies.js';
import { generateCsrfToken } from '../src/shared/security/csrf.js';

const TEST_SECRET = 'flowforge-csrf-middleware-secret-32-chars-min';
const OTHER_SECRET = 'different-csrf-middleware-secret-32-chars-min';

function createMockRequest(options: {
  method?: string;
  cookies?: Record<string, unknown>;
  headerToken?: string;
}): Request {
  return {
    method: options.method ?? 'POST',
    cookies: options.cookies,
    header: vi.fn((name: string) =>
      name.toLowerCase() === CSRF_HEADER_NAME.toLowerCase() ? options.headerToken : undefined,
    ),
  } as unknown as Request;
}

describe('verifyCsrf middleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock('../src/config/lazy-env.js');
    vi.resetModules();
  });

  it('allows valid matching signed cookie and X-CSRF-Token header without logging tokens', async () => {
    const middleware = createVerifyCsrfMiddleware(TEST_SECRET);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = generateCsrfToken(TEST_SECRET);

    const req = createMockRequest({
      method: 'POST',
      cookies: { [CSRF_COOKIE_NAME]: token },
      headerToken: token,
    });
    const next = vi.fn();

    await middleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('permits OPTIONS preflight and safe HTTP methods', async () => {
    const middleware = createVerifyCsrfMiddleware(TEST_SECRET);

    for (const method of ['OPTIONS', 'GET', 'HEAD']) {
      const req = createMockRequest({ method });
      const next = vi.fn();

      await middleware(req, {} as Response, next);
      expect(next).toHaveBeenCalledWith();
    }
  });

  it('fails closed on missing, mismatched, invalidly signed, or malformed CSRF inputs without leaking tokens', async () => {
    const middleware = createVerifyCsrfMiddleware(TEST_SECRET);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const validToken = generateCsrfToken(TEST_SECRET);
    const otherValidToken = generateCsrfToken(TEST_SECRET);
    const wrongSecretToken = generateCsrfToken(OTHER_SECRET);
    const [nonce = '', sig = ''] = validToken.split('.');
    const tamperedToken = `${nonce}.${sig[0] === 'a' ? 'b' : 'a'}${sig.slice(1)}`;

    const failureCases = [
      { cookies: undefined, headerToken: validToken },
      { cookies: {}, headerToken: validToken },
      { cookies: { [CSRF_COOKIE_NAME]: validToken }, headerToken: undefined },
      { cookies: { [CSRF_COOKIE_NAME]: validToken }, headerToken: '' },
      { cookies: { [CSRF_COOKIE_NAME]: validToken }, headerToken: otherValidToken },
      { cookies: { [CSRF_COOKIE_NAME]: validToken }, headerToken: tamperedToken },
      { cookies: { [CSRF_COOKIE_NAME]: tamperedToken }, headerToken: tamperedToken },
      { cookies: { [CSRF_COOKIE_NAME]: wrongSecretToken }, headerToken: wrongSecretToken },
      { cookies: { [CSRF_COOKIE_NAME]: 12345 }, headerToken: '12345' },
      { cookies: { [CSRF_COOKIE_NAME]: ['array'] }, headerToken: 'array' },
      { cookies: { [CSRF_COOKIE_NAME]: 'malformed-token' }, headerToken: 'malformed-token' },
    ];

    for (const testCase of failureCases) {
      const req = createMockRequest({
        method: 'POST',
        cookies: testCase.cookies,
        headerToken: testCase.headerToken,
      });
      const next = vi.fn();

      await middleware(req, {} as Response, next);

      const err = next.mock.calls[0]?.[0] as ForbiddenError;
      expect(err).toBeInstanceOf(ForbiddenError);
      expect(err.statusCode).toBe(403);
      expect(err.code).toBe('CSRF_TOKEN_INVALID');
      expect(err.message).not.toContain(validToken);
      expect(err.message).not.toContain(TEST_SECRET);
    }

    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('forwards configuration and lazy-env failures via next(error) rather than mapping to 403', async () => {
    const validFormatToken = generateCsrfToken(TEST_SECRET);
    const shortSecretMiddleware = createVerifyCsrfMiddleware('too-short');
    const req1 = createMockRequest({
      method: 'POST',
      cookies: { [CSRF_COOKIE_NAME]: validFormatToken },
      headerToken: validFormatToken,
    });
    const next1 = vi.fn();

    await shortSecretMiddleware(req1, {} as Response, next1);

    const err1 = next1.mock.calls[0]?.[0];
    expect(err1).toBeInstanceOf(Error);
    expect(err1).not.toBeInstanceOf(ForbiddenError);
    expect((err1 as Error).message).not.toContain('too-short');
    expect((err1 as Error).message).not.toContain(validFormatToken);

    vi.resetModules();
    const envFailure = new Error('Missing JWT_ACCESS_SECRET');
    vi.doMock('../src/config/lazy-env.js', () => ({
      getLazyEnv: vi.fn().mockRejectedValue(envFailure),
    }));
    const { createVerifyCsrfMiddleware: createFreshCsrfMiddleware } =
      await import('../src/middleware/verify-csrf.js');

    const lazyMiddleware = createFreshCsrfMiddleware();
    const req2 = createMockRequest({
      method: 'POST',
      cookies: { [CSRF_COOKIE_NAME]: validFormatToken },
      headerToken: validFormatToken,
    });
    const next2 = vi.fn();

    await lazyMiddleware(req2, {} as Response, next2);

    expect(next2).toHaveBeenCalledWith(envFailure);
    expect(next2.mock.calls[0]?.[0]).not.toBeInstanceOf(ForbiddenError);
  });
});
