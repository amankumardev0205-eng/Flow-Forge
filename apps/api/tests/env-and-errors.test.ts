import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { parseEnv } from '../src/config/env-schema.js';
import { validateRequest } from '../src/middleware/validate-request.js';
import { BadRequestError, ConflictError, NotFoundError } from '../src/shared/errors/app-error.js';
import { mapPrismaError } from '../src/shared/errors/prisma-error.js';

const VALID_BASE_ENV: NodeJS.ProcessEnv = {
  NODE_ENV: 'development',
  PORT: '4000',
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5433/flowforge?schema=public',
  CLIENT_URL: 'http://localhost:5173',
  TRUST_PROXY: 'false',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  ACCESS_TOKEN_TTL: '15m',
  REFRESH_TOKEN_TTL_DAYS: '30',
  COOKIE_SECURE: 'false',
  COOKIE_SAME_SITE: 'lax',
};

describe('parseEnv', () => {
  it('parses valid development environment configuration including COOKIE_SECURE=false', () => {
    const parsed = parseEnv(VALID_BASE_ENV);

    expect(parsed.PORT).toBe(4000);
    expect(parsed.TRUST_PROXY).toBe(false);
    expect(parsed.COOKIE_SECURE).toBe(false);
    expect(parsed.COOKIE_SAME_SITE).toBe('lax');
  });

  it('defaults COOKIE_SECURE based on NODE_ENV when omitted', () => {
    const devEnv: NodeJS.ProcessEnv = { ...VALID_BASE_ENV };
    delete devEnv.COOKIE_SECURE;
    expect(parseEnv(devEnv).COOKIE_SECURE).toBe(false);

    const prodEnv: NodeJS.ProcessEnv = { ...VALID_BASE_ENV, NODE_ENV: 'production' };
    delete prodEnv.COOKIE_SECURE;
    expect(parseEnv(prodEnv).COOKIE_SECURE).toBe(true);
  });

  it('validates and transforms TRUST_PROXY values', () => {
    expect(parseEnv({ ...VALID_BASE_ENV, TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(true);
    expect(parseEnv({ ...VALID_BASE_ENV, TRUST_PROXY: '1' }).TRUST_PROXY).toBe(1);
    expect(parseEnv({ ...VALID_BASE_ENV, TRUST_PROXY: '0' }).TRUST_PROXY).toBe(false);
    expect(() => parseEnv({ ...VALID_BASE_ENV, TRUST_PROXY: 'invalid' })).toThrow();
  });

  it('normalizes trailing slashes and rejects whitespace-only or path-bearing CLIENT_URLs', () => {
    const normalized = parseEnv({
      ...VALID_BASE_ENV,
      CLIENT_URL: ' https://APP.Example.com/ , http://localhost:5173/ , http://localhost:5173 ',
    });
    expect(normalized.CLIENT_URL).toBe('https://app.example.com,http://localhost:5173');

    expect(() => parseEnv({ ...VALID_BASE_ENV, CLIENT_URL: ' , ' })).toThrow();
    expect(() =>
      parseEnv({ ...VALID_BASE_ENV, CLIENT_URL: 'https://app.example.com/dashboard' }),
    ).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, CLIENT_URL: 'ftp://app.example.com' })).toThrow();
  });

  it('rejects invalid DATABASE_URL and out-of-range ACCESS_TOKEN_TTL values', () => {
    expect(() => parseEnv({ ...VALID_BASE_ENV, DATABASE_URL: '' })).toThrow();
    expect(() =>
      parseEnv({ ...VALID_BASE_ENV, DATABASE_URL: 'http://localhost:5433/flowforge' }),
    ).toThrow();

    expect(parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '24h' }).ACCESS_TOKEN_TTL).toBe('24h');
    expect(parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '86400s' }).ACCESS_TOKEN_TTL).toBe(
      '86400s',
    );
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '0m' })).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '-5m' })).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '25h' })).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '86401s' })).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '1441m' })).toThrow();
    expect(() =>
      parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '99999999999999999999s' }),
    ).toThrow();
    expect(() => parseEnv({ ...VALID_BASE_ENV, ACCESS_TOKEN_TTL: '15w' })).toThrow();
  });

  it('rejects SameSite=none when COOKIE_SECURE is false', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        COOKIE_SAME_SITE: 'none',
        COOKIE_SECURE: 'false',
      }),
    ).toThrow(/Invalid environment configuration/);
  });

  it('rejects placeholder secrets in production and short secrets everywhere', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        JWT_ACCESS_SECRET: 'too-short',
      }),
    ).toThrow();

    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        NODE_ENV: 'production',
        COOKIE_SECURE: 'true',
        JWT_ACCESS_SECRET: 'replace-with-a-long-random-secret-at-least-32-chars',
      }),
    ).toThrow();
  });
});

describe('mapPrismaError', () => {
  it('maps P2002, P2025, P2003, and field/constraint codes to structured AppError types', () => {
    const makeError = (code: string) =>
      new Prisma.PrismaClientKnownRequestError('Prisma error', {
        code,
        clientVersion: '6.19.3',
      });

    expect(mapPrismaError(makeError('P2002'))).toBeInstanceOf(ConflictError);
    expect(mapPrismaError(makeError('P2025'))).toBeInstanceOf(NotFoundError);
    expect(mapPrismaError(makeError('P2003'))).toBeInstanceOf(BadRequestError);
    expect(mapPrismaError(makeError('P2000'))).toBeInstanceOf(BadRequestError);
    expect(mapPrismaError(makeError('P2004'))).toBeInstanceOf(BadRequestError);
    expect(mapPrismaError(makeError('P2005'))).toBeInstanceOf(BadRequestError);
    expect(mapPrismaError(makeError('P2006'))).toBeInstanceOf(BadRequestError);
    expect(mapPrismaError(new Error('other'))).toBeNull();
  });
});

describe('validateRequest middleware', () => {
  it('parses params, query, and body together on success', () => {
    const middleware = validateRequest({
      params: z.object({ id: z.string().uuid() }),
      query: z.object({ page: z.coerce.number().int().min(1) }),
      body: z.object({
        email: z
          .string()
          .trim()
          .transform((value) => value.toLowerCase()),
      }),
    });

    const req = {
      params: { id: 'e80f8489-f209-468f-b225-24a129b234dd' },
      query: { page: '2' },
      body: { email: '  USER@Example.com ' },
    } as unknown as Request;
    const res = {} as Response;
    const next = vi.fn();

    middleware(req, res, next);

    expect(req.params).toEqual({ id: 'e80f8489-f209-468f-b225-24a129b234dd' });
    expect(req.query).toEqual({ page: 2 });
    expect(req.body).toEqual({ email: 'user@example.com' });
    expect(next).toHaveBeenCalledWith();
  });

  it('aggregates errors across params, query, and body with fallback targets', () => {
    const middleware = validateRequest({
      params: z.object({ id: z.string().uuid('Invalid UUID') }),
      query: z.object({ limit: z.coerce.number().min(1, 'Limit too small') }),
      body: z
        .object({ name: z.string().optional() })
        .refine((val) => val.name !== undefined, 'Body cannot be empty'),
    });

    const req = {
      params: { id: 'not-a-uuid' },
      query: { limit: '0' },
      body: {},
    } as unknown as Request;
    const res = {} as Response;
    const next = vi.fn();

    middleware(req, res, next);

    const passedError = next.mock.calls[0]?.[0] as BadRequestError;
    expect(passedError).toBeInstanceOf(BadRequestError);
    expect(passedError.code).toBe('VALIDATION_ERROR');
    expect(passedError.details).toEqual([
      { field: 'id', message: 'Invalid UUID' },
      { field: 'limit', message: 'Limit too small' },
      { field: 'body', message: 'Body cannot be empty' },
    ]);
  });
});
