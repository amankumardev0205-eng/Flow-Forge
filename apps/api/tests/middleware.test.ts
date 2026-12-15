import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createCorsOptions, parseAllowedOrigins } from '../src/config/cors-options.js';
import { errorHandler, sanitizeLogMessage } from '../src/middleware/error-handler.js';
import { notFoundHandler } from '../src/middleware/not-found.js';
import { requestIdMiddleware } from '../src/middleware/request-id.js';
import { BadRequestError, NotFoundError } from '../src/shared/errors/app-error.js';

function createMockResponse(headersSent = false) {
  const headers = new Map<string, string>();
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });

  const res = {
    headersSent,
    status,
    json,
    setHeader: vi.fn((key: string, value: string) => {
      headers.set(key.toLowerCase(), value);
    }),
  } as unknown as Response;

  return { res, status, json, headers };
}

describe('requestIdMiddleware', () => {
  it('preserves a safe incoming X-Request-Id header', () => {
    const req = { header: vi.fn().mockReturnValue('req_1234-ABCD') } as unknown as Request;
    const { res, headers } = createMockResponse();
    const next = vi.fn();

    requestIdMiddleware(req, res, next);

    expect(req.requestId).toBe('req_1234-ABCD');
    expect(headers.get('x-request-id')).toBe('req_1234-ABCD');
    expect(next).toHaveBeenCalledWith();
  });

  it('replaces missing or unsafe X-Request-Id values with a generated UUID', () => {
    const req = { header: vi.fn().mockReturnValue('bad\r\ninjection') } as unknown as Request;
    const { res, headers } = createMockResponse();
    const next = vi.fn();

    requestIdMiddleware(req, res, next);

    expect(req.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(headers.get('x-request-id')).toBe(req.requestId);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('CORS options', () => {
  it('parses, trims, normalizes, and deduplicates allowed origins', () => {
    expect(
      parseAllowedOrigins(
        ' https://APP.FlowForge.dev/ , http://localhost:5173/, http://localhost:5173 ',
      ),
    ).toEqual(['https://app.flowforge.dev', 'http://localhost:5173']);
  });

  it('allows configured origins and omits disallowed origins', () => {
    const options = createCorsOptions('http://localhost:5173,https://app.flowforge.dev');
    const originFn = options.origin as (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => void;

    const allowListed = vi.fn();
    originFn('http://localhost:5173', allowListed);
    expect(allowListed).toHaveBeenCalledWith(null, true);

    const allowUndefined = vi.fn();
    originFn(undefined, allowUndefined);
    expect(allowUndefined).toHaveBeenCalledWith(null, true);

    const rejectUnlisted = vi.fn();
    originFn('https://evil.example.com', rejectUnlisted);
    expect(rejectUnlisted).toHaveBeenCalledWith(null, false);
  });
});

describe('notFoundHandler', () => {
  it('forwards a NotFoundError to next()', () => {
    const req = {} as Request;
    const { res } = createMockResponse();
    const next = vi.fn();

    notFoundHandler(req, res, next);

    const passed = next.mock.calls[0]?.[0];
    expect(passed).toBeInstanceOf(NotFoundError);
    expect((passed as NotFoundError).statusCode).toBe(404);
  });
});

describe('errorHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('delegates to next when headers have already been sent', () => {
    const req = { requestId: 'req-12345678' } as Request;
    const { res, status } = createMockResponse(true);
    const next = vi.fn() as unknown as NextFunction;
    const err = new Error('Late error');

    errorHandler(err, req, res, next);

    expect(next).toHaveBeenCalledWith(err);
    expect(status).not.toHaveBeenCalled();
  });

  it('returns 400 INVALID_JSON on malformed JSON syntax errors', () => {
    const req = { requestId: 'req-json-1234' } as Request;
    const { res, status, json } = createMockResponse();
    const err = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
    });

    errorHandler(err, req, res, vi.fn());

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
        requestId: 'req-json-1234',
      },
    });
  });

  it('formats ZodError, Prisma errors, and AppError into standard envelopes', () => {
    const req = { requestId: 'req-fmt-1234' } as Request;

    const zodResult = z.object({ email: z.string().email('Invalid') }).safeParse({ email: 'bad' });
    expect(zodResult.success).toBe(false);
    if (!zodResult.success) {
      const { res, status, json } = createMockResponse();
      errorHandler(zodResult.error, req, res, vi.fn());
      expect(status).toHaveBeenCalledWith(400);
      expect(json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please check the submitted fields.',
          details: [{ field: 'email', message: 'Invalid' }],
          requestId: 'req-fmt-1234',
        },
      });
    }

    const prismaResp = createMockResponse();
    const p2002 = new Prisma.PrismaClientKnownRequestError('Unique', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });
    errorHandler(p2002, req, prismaResp.res, vi.fn());
    expect(prismaResp.status).toHaveBeenCalledWith(409);

    const appResp = createMockResponse();
    errorHandler(
      new BadRequestError('Invalid payload.', 'BAD_INPUT', [
        { field: 'name', message: 'Required' },
      ]),
      req,
      appResp.res,
      vi.fn(),
    );
    expect(appResp.status).toHaveBeenCalledWith(400);
    expect(appResp.json).toHaveBeenCalledWith({
      error: {
        code: 'BAD_INPUT',
        message: 'Invalid payload.',
        details: [{ field: 'name', message: 'Required' }],
        requestId: 'req-fmt-1234',
      },
    });
  });

  it('never leaks internal messages or stacks for 500 errors and sanitizes server logs', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const req = {
      requestId: 'req-500-1234',
      method: 'POST',
      path: '/api/v1/auth/login',
      originalUrl: '/api/v1/auth/login?secret=do-not-log',
    } as Request;
    const { res, status, json } = createMockResponse();

    errorHandler(
      new Error('Failed connecting to postgresql://user:topsecret@db.internal:5432/prod\nmore'),
      req,
      res,
      vi.fn(),
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
        requestId: 'req-500-1234',
      },
    });

    expect(errorSpy).toHaveBeenCalledWith('Unhandled API error:', {
      requestId: 'req-500-1234',
      method: 'POST',
      path: '/api/v1/auth/login',
      name: 'Error',
      message: 'Failed connecting to postgresql://***@db.internal:5432/prod more',
    });

    expect(sanitizeLogMessage('https://admin:pw@host\r\ninjected')).toBe(
      'https://***@host injected',
    );
  });
});
