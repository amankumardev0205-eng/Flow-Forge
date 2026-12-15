import { Prisma, type PrismaClient } from '@prisma/client';
import { getLazyEnv } from '../../config/lazy-env.js';
import { prisma as defaultPrisma } from '../../lib/prisma.js';
import { ConflictError, UnauthorizedError } from '../../shared/errors/app-error.js';
import { generateCsrfToken as defaultGenerateCsrfToken } from '../../shared/security/csrf.js';
import { signAccessToken as defaultSignAccessToken } from '../../shared/security/jwt.js';
import {
  hashPassword as defaultHashPassword,
  verifyDummyPassword as defaultVerifyDummyPassword,
  verifyPassword as defaultVerifyPassword,
} from '../../shared/security/password.js';
import {
  generateRefreshToken as defaultGenerateRefreshToken,
  hashToken as defaultHashToken,
} from '../../shared/security/tokens.js';
import { normalizeEmail } from '../../shared/validation/user-fields.js';
import { SAFE_USER_SELECT, toPublicUser } from '../users/users.types.js';
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from './auth.schema.js';
import type {
  AuthRuntimeConfig,
  AuthServiceDeps,
  AuthSessionResult,
  LogoutResult,
} from './auth.types.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type RefreshTransactionOutcome =
  | { status: 'invalid' }
  | { status: 'reused' }
  | { status: 'expired' }
  | { status: 'rotated'; result: AuthSessionResult };

function isDuplicateEmailError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }

  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.includes('email');
  }

  if (typeof target === 'string') {
    return target === 'email' || target === 'users_email_key';
  }

  return false;
}

export function createAuthService(deps: AuthServiceDeps = {}) {
  const prisma: PrismaClient = deps.prisma ?? defaultPrisma;
  const getConfig = deps.getConfig ?? getLazyEnv;
  const hashPassword = deps.hashPassword ?? defaultHashPassword;
  const verifyPassword = deps.verifyPassword ?? defaultVerifyPassword;
  const verifyDummyPassword = deps.verifyDummyPassword ?? defaultVerifyDummyPassword;
  const generateRefreshToken = deps.generateRefreshToken ?? defaultGenerateRefreshToken;
  const hashToken = deps.hashToken ?? defaultHashToken;
  const signAccessToken = deps.signAccessToken ?? defaultSignAccessToken;
  const generateCsrfToken = deps.generateCsrfToken ?? defaultGenerateCsrfToken;
  const getNow = deps.now ?? (() => new Date());

  function prepareRefreshSession(ttlDays: number, now: Date) {
    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(now.getTime() + ttlDays * MS_PER_DAY);
    return { rawRefreshToken, tokenHash, expiresAt };
  }

  async function issueClientTokens(userId: string, config: AuthRuntimeConfig) {
    const access = await signAccessToken(userId, {
      secret: config.JWT_ACCESS_SECRET,
      expiresIn: config.ACCESS_TOKEN_TTL,
    });
    const csrfToken = generateCsrfToken(config.JWT_ACCESS_SECRET);
    return {
      accessToken: access.token,
      expiresIn: access.expiresIn,
      csrfToken,
    };
  }

  async function register(rawInput: RegisterInput): Promise<AuthSessionResult> {
    const input = registerSchema.parse(rawInput);
    const normalizedEmail = normalizeEmail(input.email);
    const config = await getConfig();
    const passwordHash = await hashPassword(input.password);
    const now = getNow();
    const sessionData = prepareRefreshSession(config.REFRESH_TOKEN_TTL_DAYS, now);

    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: input.name,
            email: normalizedEmail,
            passwordHash,
          },
          select: SAFE_USER_SELECT,
        });

        await tx.refreshSession.create({
          data: {
            userId: user.id,
            tokenHash: sessionData.tokenHash,
            expiresAt: sessionData.expiresAt,
          },
        });

        const clientTokens = await issueClientTokens(user.id, config);

        return {
          user,
          accessToken: clientTokens.accessToken,
          expiresIn: clientTokens.expiresIn,
          refreshToken: sessionData.rawRefreshToken,
          csrfToken: clientTokens.csrfToken,
        };
      });
    } catch (error) {
      if (isDuplicateEmailError(error)) {
        throw new ConflictError('An account with this email already exists.');
      }
      throw error;
    }
  }

  async function login(rawInput: LoginInput): Promise<AuthSessionResult> {
    const input = loginSchema.parse(rawInput);
    const normalizedEmail = normalizeEmail(input.email);
    const config = await getConfig();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        ...SAFE_USER_SELECT,
        passwordHash: true,
      },
    });

    if (!user) {
      await verifyDummyPassword(input.password);
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const passwordMatches = await verifyPassword(user.passwordHash, input.password);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const now = getNow();
    const sessionData = prepareRefreshSession(config.REFRESH_TOKEN_TTL_DAYS, now);
    const safeUser = toPublicUser(user);

    return prisma.$transaction(async (tx) => {
      await tx.refreshSession.create({
        data: {
          userId: safeUser.id,
          tokenHash: sessionData.tokenHash,
          expiresAt: sessionData.expiresAt,
        },
      });

      const clientTokens = await issueClientTokens(safeUser.id, config);

      return {
        user: safeUser,
        accessToken: clientTokens.accessToken,
        expiresIn: clientTokens.expiresIn,
        refreshToken: sessionData.rawRefreshToken,
        csrfToken: clientTokens.csrfToken,
      };
    });
  }

  async function refresh(rawRefreshToken: string | undefined): Promise<AuthSessionResult> {
    if (typeof rawRefreshToken !== 'string' || rawRefreshToken.trim().length === 0) {
      throw new UnauthorizedError('Refresh session is missing.', 'INVALID_REFRESH_TOKEN');
    }

    const config = await getConfig();
    const presentedTokenHash = hashToken(rawRefreshToken);
    const now = getNow();
    const nextSessionData = prepareRefreshSession(config.REFRESH_TOKEN_TTL_DAYS, now);

    // Return a discriminated outcome for reuse/expiry so revocation commits before throwing 401;
    // throw directly on token-generation failures so rotation rolls back atomically.
    const outcome = await prisma.$transaction<RefreshTransactionOutcome>(async (tx) => {
      const existingSession = await tx.refreshSession.findUnique({
        where: { tokenHash: presentedTokenHash },
        select: {
          id: true,
          userId: true,
          expiresAt: true,
          revokedAt: true,
          user: {
            select: SAFE_USER_SELECT,
          },
        },
      });

      if (!existingSession) {
        return { status: 'invalid' };
      }

      if (existingSession.revokedAt !== null) {
        await tx.refreshSession.updateMany({
          where: {
            userId: existingSession.userId,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });
        return { status: 'reused' };
      }

      if (existingSession.expiresAt <= now) {
        await tx.refreshSession.updateMany({
          where: {
            id: existingSession.id,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });
        return { status: 'expired' };
      }

      const rotated = await tx.refreshSession.updateMany({
        where: {
          id: existingSession.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          revokedAt: now,
          lastUsedAt: now,
        },
      });

      if (rotated.count === 0) {
        await tx.refreshSession.updateMany({
          where: {
            userId: existingSession.userId,
            revokedAt: null,
          },
          data: {
            revokedAt: now,
          },
        });
        return { status: 'reused' };
      }

      await tx.refreshSession.create({
        data: {
          userId: existingSession.userId,
          tokenHash: nextSessionData.tokenHash,
          expiresAt: nextSessionData.expiresAt,
        },
      });

      const clientTokens = await issueClientTokens(existingSession.userId, config);

      return {
        status: 'rotated',
        result: {
          user: existingSession.user,
          accessToken: clientTokens.accessToken,
          expiresIn: clientTokens.expiresIn,
          refreshToken: nextSessionData.rawRefreshToken,
          csrfToken: clientTokens.csrfToken,
        },
      };
    });

    switch (outcome.status) {
      case 'invalid':
        throw new UnauthorizedError('Session is invalid.', 'INVALID_REFRESH_TOKEN');
      case 'reused':
        throw new UnauthorizedError('Session has been revoked.', 'SESSION_REVOKED');
      case 'expired':
        throw new UnauthorizedError('Session has expired.', 'REFRESH_TOKEN_EXPIRED');
      case 'rotated':
        return outcome.result;
    }
  }

  async function logout(rawRefreshToken: string | undefined): Promise<LogoutResult> {
    if (typeof rawRefreshToken !== 'string' || rawRefreshToken.trim().length === 0) {
      return { revoked: false };
    }

    const tokenHash = hashToken(rawRefreshToken);
    const result = await prisma.refreshSession.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: getNow(),
      },
    });

    return { revoked: result.count > 0 };
  }

  return {
    register,
    login,
    refresh,
    logout,
  };
}

export const authService = createAuthService();
