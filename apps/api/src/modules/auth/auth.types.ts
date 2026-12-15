import type { PrismaClient } from '@prisma/client';
import type { EnvConfig } from '../../config/env-schema.js';
import type { AccessTokenConfig, SignedAccessToken } from '../../shared/security/jwt.js';
import type { PublicUser } from '../users/users.types.js';

export type AuthRuntimeConfig = Pick<
  EnvConfig,
  'JWT_ACCESS_SECRET' | 'ACCESS_TOKEN_TTL' | 'REFRESH_TOKEN_TTL_DAYS'
>;

export interface AuthSessionResult {
  user: PublicUser;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  csrfToken: string;
}

export interface LogoutResult {
  revoked: boolean;
}

export interface AuthServiceDeps {
  prisma?: PrismaClient;
  getConfig?: () => Promise<AuthRuntimeConfig>;
  hashPassword?: (password: string) => Promise<string>;
  verifyPassword?: (passwordHash: string | null | undefined, candidate: string) => Promise<boolean>;
  verifyDummyPassword?: (candidate: string) => Promise<boolean>;
  generateRefreshToken?: () => string;
  hashToken?: (token: string) => string;
  signAccessToken?: (userId: string, config: AccessTokenConfig) => Promise<SignedAccessToken>;
  generateCsrfToken?: (secret: string) => string;
  now?: () => Date;
}
