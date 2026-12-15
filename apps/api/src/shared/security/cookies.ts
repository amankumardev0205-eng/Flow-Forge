import type { CookieOptions, Response } from 'express';
import type { EnvConfig } from '../../config/env-schema.js';

export const REFRESH_COOKIE_NAME = 'flowforge_refresh';
export const CSRF_COOKIE_NAME = 'flowforge_csrf';
export const AUTH_COOKIE_PATH = '/api/v1/auth';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type AuthCookieConfig = Pick<
  EnvConfig,
  'COOKIE_SECURE' | 'COOKIE_SAME_SITE' | 'REFRESH_TOKEN_TTL_DAYS'
>;

export type ClearCookieConfig = Pick<EnvConfig, 'COOKIE_SECURE' | 'COOKIE_SAME_SITE'>;

function getRefreshMaxAgeMs(ttlDays: number): number {
  if (!Number.isInteger(ttlDays) || ttlDays < 1) {
    throw new Error('REFRESH_TOKEN_TTL_DAYS must be a positive integer.');
  }

  return ttlDays * MS_PER_DAY;
}

export function getClearAuthCookieOptions(config: ClearCookieConfig): CookieOptions {
  return {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: config.COOKIE_SAME_SITE,
    path: AUTH_COOKIE_PATH,
  };
}

function buildAuthCookieOptions(config: AuthCookieConfig): CookieOptions {
  return {
    ...getClearAuthCookieOptions(config),
    maxAge: getRefreshMaxAgeMs(config.REFRESH_TOKEN_TTL_DAYS),
  };
}

export function getRefreshCookieOptions(config: AuthCookieConfig): CookieOptions {
  return buildAuthCookieOptions(config);
}

export function getCsrfCookieOptions(config: AuthCookieConfig): CookieOptions {
  return buildAuthCookieOptions(config);
}

export function setCsrfCookie(res: Response, csrfToken: string, config: AuthCookieConfig): void {
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions(config));
}

export function setAuthCookies(
  res: Response,
  tokens: { refreshToken: string; csrfToken: string },
  config: AuthCookieConfig,
): void {
  res.cookie(REFRESH_COOKIE_NAME, tokens.refreshToken, getRefreshCookieOptions(config));
  res.cookie(CSRF_COOKIE_NAME, tokens.csrfToken, getCsrfCookieOptions(config));
}

export function clearAuthCookies(res: Response, config: ClearCookieConfig): void {
  const clearOptions = getClearAuthCookieOptions(config);
  res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
  res.clearCookie(CSRF_COOKIE_NAME, clearOptions);
}
