import { randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { z } from 'zod';
import { UnauthorizedError } from '../errors/app-error.js';

export const JWT_ALGORITHM = 'HS256';
export const JWT_ISSUER = 'flowforge-api';
export const JWT_AUDIENCE = 'flowforge-web';
export const DEFAULT_ACCESS_TOKEN_TTL = '15m';
export const MAX_ACCESS_TOKEN_TTL_SECONDS = 86_400; // 24 hours

const uuidSchema = z.string().uuid();
const durationPattern = /^([1-9]\d*)([smhd])$/;

export interface AccessTokenConfig {
  secret: string;
  expiresIn?: string;
}

export interface SignedAccessToken {
  token: string;
  jti: string;
  expiresIn: number;
}

export interface VerifiedAccessToken {
  userId: string;
  jti: string;
  iat: number;
  exp: number;
}

function getSecretKey(secret: string): Uint8Array {
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error('JWT signing secret must be at least 32 characters long.');
  }

  return new TextEncoder().encode(secret);
}

const UNIT_MULTIPLIERS: Record<'s' | 'm' | 'h' | 'd', number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
};

export function parseDurationToSeconds(
  duration: string,
  maxSeconds: number = MAX_ACCESS_TOKEN_TTL_SECONDS,
): number {
  if (typeof duration !== 'string') {
    throw new Error('Invalid token duration format.');
  }

  const match = durationPattern.exec(duration);
  const rawAmount = match?.[1];
  const unit = match?.[2] as 's' | 'm' | 'h' | 'd' | undefined;

  if (!rawAmount || !unit) {
    throw new Error('Invalid token duration format.');
  }

  const amount = Number(rawAmount);
  if (!Number.isSafeInteger(amount) || amount < 1) {
    throw new Error('Token duration value is out of safe integer range.');
  }

  const multiplier = UNIT_MULTIPLIERS[unit];
  const totalSeconds = amount * multiplier;

  if (!Number.isSafeInteger(totalSeconds) || totalSeconds < 1 || totalSeconds > maxSeconds) {
    throw new Error(`Token duration must not exceed ${maxSeconds} seconds.`);
  }

  return totalSeconds;
}

export async function signAccessToken(
  userId: string,
  config: AccessTokenConfig,
): Promise<SignedAccessToken> {
  const parsedUserId = uuidSchema.safeParse(userId);
  if (!parsedUserId.success) {
    throw new Error('Access token subject must be a valid UUID.');
  }

  const ttl = config.expiresIn ?? DEFAULT_ACCESS_TOKEN_TTL;
  const expiresIn = parseDurationToSeconds(ttl);
  const jti = randomUUID();
  const secretKey = getSecretKey(config.secret);

  const token = await new SignJWT({})
    .setProtectedHeader({ alg: JWT_ALGORITHM, typ: 'JWT' })
    .setIssuer(JWT_ISSUER)
    .setAudience(JWT_AUDIENCE)
    .setSubject(parsedUserId.data)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secretKey);

  return {
    token,
    jti,
    expiresIn,
  };
}

export async function verifyAccessToken(
  token: string,
  secret: string,
): Promise<VerifiedAccessToken> {
  if (typeof token !== 'string' || token.trim().length === 0) {
    throw new UnauthorizedError('Invalid or missing access token.');
  }

  const secretKey = getSecretKey(secret);

  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: [JWT_ALGORITHM],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    const parsedSubject = uuidSchema.safeParse(payload.sub);
    const parsedJti = uuidSchema.safeParse(payload.jti);
    if (!parsedSubject.success || !parsedJti.success) {
      throw new UnauthorizedError('Invalid access token claims.');
    }

    if (typeof payload.iat !== 'number' || typeof payload.exp !== 'number') {
      throw new UnauthorizedError('Invalid access token timestamps.');
    }

    return {
      userId: parsedSubject.data,
      jti: parsedJti.data,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }

    throw new UnauthorizedError('Invalid or expired access token.');
  }
}
