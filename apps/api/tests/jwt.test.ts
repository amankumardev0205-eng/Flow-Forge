import { SignJWT } from 'jose';
import { describe, expect, it } from 'vitest';
import {
  JWT_ALGORITHM,
  JWT_AUDIENCE,
  JWT_ISSUER,
  MAX_ACCESS_TOKEN_TTL_SECONDS,
  parseDurationToSeconds,
  signAccessToken,
  verifyAccessToken,
} from '../src/shared/security/jwt.js';
import { UnauthorizedError } from '../src/shared/errors/app-error.js';

const TEST_SECRET = 'flowforge-jwt-signing-secret-minimum-32-chars';
const WRONG_SECRET = 'wrong-jwt-signing-secret-at-least-32-characters';
const VALID_USER_ID = 'e80f8489-f209-468f-b225-24a129b234dd';

describe('JWT access-token utilities', () => {
  it('signs and verifies HS256 access tokens with expected claims and UUID jti', async () => {
    const signed = await signAccessToken(VALID_USER_ID, {
      secret: TEST_SECRET,
      expiresIn: '15m',
    });

    expect(signed.expiresIn).toBe(900);
    expect(signed.jti).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

    const verified = await verifyAccessToken(signed.token, TEST_SECRET);
    expect(verified.userId).toBe(VALID_USER_ID);
    expect(verified.jti).toBe(signed.jti);
    expect(verified.exp - verified.iat).toBe(900);
  });

  it('rejects expired tokens', async () => {
    const now = Math.floor(Date.now() / 1000);
    const expiredToken = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(VALID_USER_ID)
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt(now - 120)
      .setExpirationTime(now - 10)
      .sign(new TextEncoder().encode(TEST_SECRET));

    await expect(verifyAccessToken(expiredToken, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('rejects empty, whitespace-only, malformed tokens, and short/invalid secrets', async () => {
    await expect(verifyAccessToken('', TEST_SECRET)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(verifyAccessToken('   ', TEST_SECRET)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(verifyAccessToken('not-a-jwt', TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(verifyAccessToken('a.b.c', TEST_SECRET)).rejects.toBeInstanceOf(UnauthorizedError);

    await expect(signAccessToken(VALID_USER_ID, { secret: '' })).rejects.toThrow();
    await expect(signAccessToken(VALID_USER_ID, { secret: 'short-secret' })).rejects.toThrow();
    await expect(verifyAccessToken('a.b.c', 'short-secret')).rejects.toThrow();
  });

  it('rejects tokens signed with a wrong secret', async () => {
    const signed = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });
    await expect(verifyAccessToken(signed.token, WRONG_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('rejects tokens with incorrect issuer or audience', async () => {
    const wrongIssuer = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer('other-api')
      .setAudience(JWT_AUDIENCE)
      .setSubject(VALID_USER_ID)
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_SECRET));

    const wrongAudience = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience('other-web')
      .setSubject(VALID_USER_ID)
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_SECRET));

    await expect(verifyAccessToken(wrongIssuer, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(verifyAccessToken(wrongAudience, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('rejects tokens with non-UUID subject, non-UUID jti, or unsupported algorithms', async () => {
    await expect(signAccessToken('not-a-uuid', { secret: TEST_SECRET })).rejects.toThrow();

    const nonUuidSubToken = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject('not-a-uuid')
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_SECRET));

    const nonUuidJtiToken = await new SignJWT({})
      .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(VALID_USER_ID)
      .setJti('not-a-uuid')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_SECRET));

    const wrongAlgToken = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS512', typ: 'JWT' })
      .setIssuer(JWT_ISSUER)
      .setAudience(JWT_AUDIENCE)
      .setSubject(VALID_USER_ID)
      .setJti('11111111-1111-4111-8111-111111111111')
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(new TextEncoder().encode(TEST_SECRET));

    const unsignedToken = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(
      JSON.stringify({
        iss: JWT_ISSUER,
        aud: JWT_AUDIENCE,
        sub: VALID_USER_ID,
        jti: '11111111-1111-4111-8111-111111111111',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    ).toString('base64url')}.`;

    await expect(verifyAccessToken(nonUuidSubToken, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(verifyAccessToken(nonUuidJtiToken, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(verifyAccessToken(wrongAlgToken, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
    await expect(verifyAccessToken(unsignedToken, TEST_SECRET)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('enforces duration format, safe integers, and the 24-hour maximum cap', () => {
    expect(MAX_ACCESS_TOKEN_TTL_SECONDS).toBe(86_400);
    expect(parseDurationToSeconds('30s')).toBe(30);
    expect(parseDurationToSeconds('15m')).toBe(900);
    expect(parseDurationToSeconds('2h')).toBe(7200);
    expect(parseDurationToSeconds('24h')).toBe(86_400);
    expect(parseDurationToSeconds('1440m')).toBe(86_400);
    expect(parseDurationToSeconds('86400s')).toBe(86_400);
    expect(parseDurationToSeconds('1d')).toBe(86_400);

    expect(() => parseDurationToSeconds('86401s')).toThrow();
    expect(() => parseDurationToSeconds('1441m')).toThrow();
    expect(() => parseDurationToSeconds('25h')).toThrow();
    expect(() => parseDurationToSeconds('2d')).toThrow();
    expect(() => parseDurationToSeconds('0m')).toThrow();
    expect(() => parseDurationToSeconds('-15m')).toThrow();
    expect(() => parseDurationToSeconds('1.5h')).toThrow();
    expect(() => parseDurationToSeconds('99999999999999999999s')).toThrow();
    expect(() => parseDurationToSeconds('invalid')).toThrow();
  });
});
