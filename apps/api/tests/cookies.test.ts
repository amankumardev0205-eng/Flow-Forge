import type { Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import {
  AUTH_COOKIE_PATH,
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  getClearAuthCookieOptions,
  getCsrfCookieOptions,
  getRefreshCookieOptions,
  setAuthCookies,
  setCsrfCookie,
} from '../src/shared/security/cookies.js';

describe('cookie helpers', () => {
  it('uses expected names, restricted path, HttpOnly, secure, SameSite, and maxAge', () => {
    const devConfig = {
      COOKIE_SECURE: false,
      COOKIE_SAME_SITE: 'lax' as const,
      REFRESH_TOKEN_TTL_DAYS: 30,
    };

    expect(REFRESH_COOKIE_NAME).toBe('flowforge_refresh');
    expect(CSRF_COOKIE_NAME).toBe('flowforge_csrf');
    expect(AUTH_COOKIE_PATH).toBe('/api/v1/auth');

    const refreshOptions = getRefreshCookieOptions(devConfig);
    const csrfOptions = getCsrfCookieOptions(devConfig);

    expect(refreshOptions).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
    expect(csrfOptions).toEqual(refreshOptions);
  });

  it('sets cross-domain production cookie attributes and clears with matching attributes', () => {
    const prodConfig = {
      COOKIE_SECURE: true,
      COOKIE_SAME_SITE: 'none' as const,
      REFRESH_TOKEN_TTL_DAYS: 14,
    };

    const cookie = vi.fn();
    const clearCookie = vi.fn();
    const res = { cookie, clearCookie } as unknown as Response;

    setCsrfCookie(res, 'csrf-tok', prodConfig);
    expect(cookie).toHaveBeenCalledWith(
      'flowforge_csrf',
      'csrf-tok',
      getCsrfCookieOptions(prodConfig),
    );

    cookie.mockClear();
    setAuthCookies(res, { refreshToken: 'ref-tok', csrfToken: 'csrf-tok' }, prodConfig);
    expect(cookie).toHaveBeenNthCalledWith(
      1,
      'flowforge_refresh',
      'ref-tok',
      getRefreshCookieOptions(prodConfig),
    );
    expect(cookie).toHaveBeenNthCalledWith(
      2,
      'flowforge_csrf',
      'csrf-tok',
      getCsrfCookieOptions(prodConfig),
    );

    clearAuthCookies(res, prodConfig);
    const expectedClear = getClearAuthCookieOptions(prodConfig);
    expect(expectedClear).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/api/v1/auth',
    });
    expect(clearCookie).toHaveBeenNthCalledWith(1, 'flowforge_refresh', expectedClear);
    expect(clearCookie).toHaveBeenNthCalledWith(2, 'flowforge_csrf', expectedClear);
  });

  it('rejects zero, negative, and non-integer REFRESH_TOKEN_TTL_DAYS values', () => {
    for (const invalidDays of [0, -1, 1.5, Number.NaN]) {
      const badConfig = {
        COOKIE_SECURE: false,
        COOKIE_SAME_SITE: 'lax' as const,
        REFRESH_TOKEN_TTL_DAYS: invalidDays,
      };
      expect(() => getRefreshCookieOptions(badConfig)).toThrow();
      expect(() => getCsrfCookieOptions(badConfig)).toThrow();
    }
  });
});
