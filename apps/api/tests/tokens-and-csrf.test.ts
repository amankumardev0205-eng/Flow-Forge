import { describe, expect, it } from 'vitest';
import {
  generateCsrfToken,
  signCsrfNonce,
  timingSafeEqualStrings,
  verifyCsrfTokenSignature,
  verifyDoubleSubmitCsrf,
} from '../src/shared/security/csrf.js';
import {
  REFRESH_TOKEN_BYTE_LENGTH,
  generateRefreshToken,
  hashToken,
} from '../src/shared/security/tokens.js';

const TEST_SECRET = 'flowforge-test-jwt-secret-at-least-32-characters-long';
const OTHER_SECRET = 'another-test-jwt-secret-that-is-32-characters-minimum';

describe('opaque refresh-token utilities', () => {
  it('generates cryptographically random base64url tokens of expected length', () => {
    const tokenA = generateRefreshToken();
    const tokenB = generateRefreshToken();

    const expectedLength = Math.ceil((REFRESH_TOKEN_BYTE_LENGTH * 4) / 3);
    expect(tokenA).toMatch(new RegExp(`^[A-Za-z0-9_-]{${expectedLength}}$`));
    expect(tokenB).toMatch(new RegExp(`^[A-Za-z0-9_-]{${expectedLength}}$`));
    expect(tokenA).not.toBe(tokenB);
  });

  it('hashes tokens deterministically with SHA-256 hex without returning the raw token', () => {
    const rawToken = generateRefreshToken();
    const hash1 = hashToken(rawToken);
    const hash2 = hashToken(rawToken);
    const otherHash = hashToken(generateRefreshToken());

    expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(rawToken);
    expect(hash1).not.toBe(otherHash);
    expect(() => hashToken('')).toThrow();
  });
});

describe('CSRF token signing and verification utilities', () => {
  it('generates unique valid signed CSRF tokens', () => {
    const tokenA = generateCsrfToken(TEST_SECRET);
    const tokenB = generateCsrfToken(TEST_SECRET);

    expect(tokenA).not.toBe(tokenB);
    expect(verifyCsrfTokenSignature(tokenA, TEST_SECRET)).toBe(true);
    expect(verifyCsrfTokenSignature(tokenB, TEST_SECRET)).toBe(true);
    expect(verifyDoubleSubmitCsrf(tokenA, tokenA, TEST_SECRET)).toBe(true);
  });

  it('rejects tampered tokens, wrong signatures, wrong secrets, and mismatched cookie/header tokens', () => {
    const token = generateCsrfToken(TEST_SECRET);
    const [nonce = '', sig = ''] = token.split('.');
    const flippedSig = `${sig[0] === 'a' ? 'b' : 'a'}${sig.slice(1)}`;
    const flippedNonce = `${nonce[0] === 'a' ? 'b' : 'a'}${nonce.slice(1)}`;

    expect(verifyCsrfTokenSignature(`${nonce}.${flippedSig}`, TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature(`${flippedNonce}.${sig}`, TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature(token, OTHER_SECRET)).toBe(false);

    const token2 = generateCsrfToken(TEST_SECRET);
    expect(verifyDoubleSubmitCsrf(token, token2, TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(token, `${nonce}.${flippedSig}`, TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(token, 12345, TEST_SECRET)).toBe(false);
  });

  it('rejects malformed CSRF inputs safely and rejects invalid signing secrets', () => {
    const validToken = generateCsrfToken(TEST_SECRET);

    expect(verifyCsrfTokenSignature('', TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature(null, TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature(undefined, TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature(123, TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature('no-separator', TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature('a.b.c', TEST_SECRET)).toBe(false);
    expect(verifyCsrfTokenSignature('short.sig', TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(undefined, validToken, TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(validToken, undefined, TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(null, validToken, TEST_SECRET)).toBe(false);
    expect(verifyDoubleSubmitCsrf(validToken, null, TEST_SECRET)).toBe(false);

    expect(() => signCsrfNonce('bad-nonce', TEST_SECRET)).toThrow();
    expect(() => generateCsrfToken('too-short')).toThrow();
    expect(() => verifyCsrfTokenSignature(validToken, 'too-short')).toThrow();
  });

  it('handles non-string inputs, mismatched lengths, and multi-byte UTF-8 in constant-time comparison', () => {
    expect(timingSafeEqualStrings('abc123', 'abc123')).toBe(true);
    expect(timingSafeEqualStrings('héllo-🔐', 'héllo-🔐')).toBe(true);
    expect(timingSafeEqualStrings('abc123', 'abc124')).toBe(false);
    expect(timingSafeEqualStrings('abc', 'abcd')).toBe(false);
    expect(timingSafeEqualStrings('a', 'é')).toBe(false);
    expect(timingSafeEqualStrings(null, 'abc')).toBe(false);
    expect(timingSafeEqualStrings('abc', undefined)).toBe(false);
    expect(timingSafeEqualStrings(123, 123)).toBe(false);
    expect(timingSafeEqualStrings({}, 'abc')).toBe(false);
  });
});
