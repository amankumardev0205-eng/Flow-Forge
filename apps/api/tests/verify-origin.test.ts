import type { Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVerifyOriginMiddleware } from '../src/middleware/verify-origin.js';
import { ForbiddenError } from '../src/shared/errors/app-error.js';

const CLIENT_URL = 'http://localhost:5173,https://app.flowforge.dev';

function createMockRequest(options: {
  method?: string;
  headers?: Record<string, string | undefined>;
}): Request {
  const normalizedHeaders = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(options.headers ?? {})) {
    normalizedHeaders.set(key.toLowerCase(), value);
  }

  return {
    method: options.method ?? 'POST',
    header: vi.fn((name: string) => normalizedHeaders.get(name.toLowerCase())),
  } as unknown as Request;
}

describe('verifyOrigin middleware', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock('../src/config/lazy-env.js');
    vi.resetModules();
  });

  it('allows mutations with a valid configured Origin', async () => {
    const middleware = createVerifyOriginMiddleware(CLIENT_URL);

    for (const origin of ['http://localhost:5173', 'https://APP.FlowForge.dev']) {
      const req = createMockRequest({ method: 'POST', headers: { origin } });
      const next = vi.fn();

      await middleware(req, {} as Response, next);
      expect(next).toHaveBeenCalledWith();
    }
  });

  it('falls back to normalized Referer origin when Origin header is absent', async () => {
    const middleware = createVerifyOriginMiddleware(CLIENT_URL);
    const req = createMockRequest({
      method: 'POST',
      headers: { referer: 'https://app.flowforge.dev/app/projects?tab=board' },
    });
    const next = vi.fn();

    await middleware(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('does not fall back to Referer when a malicious Origin header is present', async () => {
    const middleware = createVerifyOriginMiddleware(CLIENT_URL);
    const req = createMockRequest({
      method: 'POST',
      headers: {
        origin: 'https://evil.example.com',
        referer: 'http://localhost:5173/auth/login',
      },
    });
    const next = vi.fn();

    await middleware(req, {} as Response, next);

    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(ForbiddenError);
    expect((err as ForbiddenError).code).toBe('FORBIDDEN_ORIGIN');
  });

  it('rejects untrusted, deceptive prefix/suffix, malformed, credential-bearing, and missing origins', async () => {
    const middleware = createVerifyOriginMiddleware(CLIENT_URL);

    const badHeaderSets: Array<Record<string, string | undefined>> = [
      {},
      { origin: '' },
      { origin: 'null' },
      { origin: 'not-a-url' },
      { origin: 'ftp://app.flowforge.dev' },
      { origin: 'http://localhost:5173/path' },
      { origin: 'http://attacker:pw@localhost:5173' },
      { origin: 'https://app.flowforge.dev.evil.com' },
      { origin: 'https://evil-app.flowforge.dev' },
      { origin: 'http://localhost:51730' },
      { referer: 'https://app.flowforge.dev.evil.com/login' },
      { referer: 'javascript:alert(1)' },
      { referer: 'not-a-valid-referer' },
      {
        'x-forwarded-host': 'localhost:5173',
        'x-forwarded-proto': 'http',
      },
    ];

    for (const headers of badHeaderSets) {
      const req = createMockRequest({ method: 'POST', headers });
      const next = vi.fn();

      await middleware(req, {} as Response, next);

      const err = next.mock.calls[0]?.[0];
      expect(err).toBeInstanceOf(ForbiddenError);
      expect((err as ForbiddenError).statusCode).toBe(403);
      expect((err as ForbiddenError).code).toBe('FORBIDDEN_ORIGIN');
    }
  });

  it('permits OPTIONS preflight and safe HTTP methods (GET, HEAD)', async () => {
    const middleware = createVerifyOriginMiddleware(CLIENT_URL);

    for (const method of ['OPTIONS', 'GET', 'HEAD']) {
      const req = createMockRequest({ method, headers: {} });
      const next = vi.fn();

      await middleware(req, {} as Response, next);
      expect(next).toHaveBeenCalledWith();
    }
  });

  it('forwards lazy-env configuration failures via next(error) rather than mapping to 403', async () => {
    vi.resetModules();
    const envFailure = new Error('Environment configuration unavailable');
    vi.doMock('../src/config/lazy-env.js', () => ({
      getLazyEnv: vi.fn().mockRejectedValue(envFailure),
    }));
    const { createVerifyOriginMiddleware: createFreshOriginMiddleware } =
      await import('../src/middleware/verify-origin.js');

    const lazyMiddleware = createFreshOriginMiddleware();
    const req = createMockRequest({
      method: 'POST',
      headers: { origin: 'http://localhost:5173' },
    });
    const next = vi.fn();

    await lazyMiddleware(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith(envFailure);
    expect(next.mock.calls[0]?.[0]).not.toBeInstanceOf(ForbiddenError);
  });
});
