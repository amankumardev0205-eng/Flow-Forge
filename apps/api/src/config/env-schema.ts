import { z } from 'zod';
import {
  DEFAULT_ACCESS_TOKEN_TTL,
  MAX_ACCESS_TOKEN_TTL_SECONDS,
  parseDurationToSeconds,
} from '../shared/security/jwt.js';

const booleanStringSchema = z.enum(['true', 'false']).transform((value) => value === 'true');

const trustProxySchema = z
  .string()
  .trim()
  .refine(
    (value) => value === 'true' || value === 'false' || /^\d+$/.test(value),
    'TRUST_PROXY must be true, false, or a non-negative integer hop count',
  )
  .transform((value): boolean | number => {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
    const hops = Number.parseInt(value, 10);
    return hops === 0 ? false : hops;
  });

const databaseUrlSchema = z
  .string()
  .trim()
  .min(1, 'DATABASE_URL is required')
  .refine((value) => {
    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === 'postgresql:' || parsed.protocol === 'postgres:') &&
        parsed.hostname.length > 0
      );
    } catch {
      return false;
    }
  }, 'DATABASE_URL must be a valid PostgreSQL connection URL');

function normalizeOriginEntry(rawOrigin: string): string | null {
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if ((parsed.pathname !== '/' && parsed.pathname !== '') || parsed.search || parsed.hash) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

const clientUrlSchema = z
  .string()
  .trim()
  .min(1, 'CLIENT_URL is required')
  .transform((value, ctx) => {
    const rawItems = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (rawItems.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'CLIENT_URL must contain at least one valid http(s) origin',
      });
      return z.NEVER;
    }

    const normalized: string[] = [];
    for (const item of rawItems) {
      const origin = normalizeOriginEntry(item);
      if (!origin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'CLIENT_URL must contain valid http(s) origins without paths or query strings',
        });
        return z.NEVER;
      }
      if (!normalized.includes(origin)) {
        normalized.push(origin);
      }
    }

    return normalized.join(',');
  });

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    DATABASE_URL: databaseUrlSchema,
    CLIENT_URL: clientUrlSchema.default('http://localhost:5173'),
    TRUST_PROXY: trustProxySchema.default('false'),
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
    ACCESS_TOKEN_TTL: z
      .string()
      .refine((value) => {
        try {
          parseDurationToSeconds(value, MAX_ACCESS_TOKEN_TTL_SECONDS);
          return true;
        } catch {
          return false;
        }
      }, `ACCESS_TOKEN_TTL must be a positive duration (e.g. 15m) up to ${MAX_ACCESS_TOKEN_TTL_SECONDS} seconds (24h)`)
      .default(DEFAULT_ACCESS_TOKEN_TTL),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    COOKIE_SECURE: booleanStringSchema.optional(),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  })
  .superRefine((data, ctx) => {
    const resolvedCookieSecure = data.COOKIE_SECURE ?? data.NODE_ENV === 'production';

    if (data.COOKIE_SAME_SITE === 'none' && !resolvedCookieSecure) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none',
      });
    }

    if (
      data.NODE_ENV === 'production' &&
      data.JWT_ACCESS_SECRET.toLowerCase().includes('replace-with')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_ACCESS_SECRET'],
        message: 'JWT_ACCESS_SECRET cannot use a placeholder value in production',
      });
    }
  })
  .transform((data) => ({
    ...data,
    COOKIE_SECURE: data.COOKIE_SECURE ?? data.NODE_ENV === 'production',
  }));

export type EnvConfig = z.infer<typeof envSchema>;

export function parseEnv(source: NodeJS.ProcessEnv): EnvConfig {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    throw new Error(`Invalid environment configuration: ${JSON.stringify(fieldErrors)}`);
  }

  return parsed.data;
}
