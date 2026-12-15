import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

const CSRF_NONCE_BYTE_LENGTH = 32;
const CSRF_NONCE_LENGTH = 43;
const CSRF_SIGNATURE_LENGTH = 43;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

const CSRF_HKDF_SALT = Buffer.from('flowforge-csrf-hkdf-salt-v1', 'utf8');
const CSRF_HKDF_INFO = Buffer.from('flowforge:csrf:hmac-sha256:v1', 'utf8');

function deriveCsrfSigningKey(jwtSecret: string): Buffer {
  if (typeof jwtSecret !== 'string' || jwtSecret.length < 32) {
    throw new Error('Signing secret must be at least 32 characters long.');
  }

  return Buffer.from(
    hkdfSync('sha256', Buffer.from(jwtSecret, 'utf8'), CSRF_HKDF_SALT, CSRF_HKDF_INFO, 32),
  );
}

export function timingSafeEqualStrings(a: unknown, b: unknown): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }

  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');

  if (bufA.length !== bufB.length) {
    return false;
  }

  return timingSafeEqual(bufA, bufB);
}

export function signCsrfNonce(nonce: string, jwtSecret: string): string {
  if (
    typeof nonce !== 'string' ||
    nonce.length !== CSRF_NONCE_LENGTH ||
    !BASE64URL_PATTERN.test(nonce)
  ) {
    throw new Error('Invalid CSRF nonce format.');
  }

  const key = deriveCsrfSigningKey(jwtSecret);
  return createHmac('sha256', key).update(nonce, 'utf8').digest('base64url');
}

export function generateCsrfToken(jwtSecret: string): string {
  const nonce = randomBytes(CSRF_NONCE_BYTE_LENGTH).toString('base64url');
  const signature = signCsrfNonce(nonce, jwtSecret);
  return `${nonce}.${signature}`;
}

export function verifyCsrfTokenSignature(token: unknown, jwtSecret: string): boolean {
  if (typeof token !== 'string') {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [nonce, signature] = parts;
  if (
    !nonce ||
    !signature ||
    nonce.length !== CSRF_NONCE_LENGTH ||
    signature.length !== CSRF_SIGNATURE_LENGTH ||
    !BASE64URL_PATTERN.test(nonce) ||
    !BASE64URL_PATTERN.test(signature)
  ) {
    return false;
  }

  const expectedSignature = signCsrfNonce(nonce, jwtSecret);
  return timingSafeEqualStrings(signature, expectedSignature);
}

export function verifyDoubleSubmitCsrf(
  cookieToken: unknown,
  headerToken: unknown,
  jwtSecret: string,
): boolean {
  if (!verifyCsrfTokenSignature(cookieToken, jwtSecret)) {
    return false;
  }

  if (typeof headerToken !== 'string') {
    return false;
  }

  return timingSafeEqualStrings(cookieToken, headerToken);
}
