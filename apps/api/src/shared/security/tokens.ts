import { createHash, randomBytes } from 'node:crypto';

export const REFRESH_TOKEN_BYTE_LENGTH = 48;

export function generateRefreshToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTE_LENGTH).toString('base64url');
}

export function hashToken(token: string): string {
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('Token must be a non-empty string.');
  }

  return createHash('sha256').update(token, 'utf8').digest('hex');
}
