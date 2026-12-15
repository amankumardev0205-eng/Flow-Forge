import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { createCorsOptions } from '../src/config/cors-options.js';
import { createAuthenticateMiddleware } from '../src/middleware/authenticate.js';
import { createUsersController } from '../src/modules/users/users.controller.js';
import { createUsersRouter } from '../src/modules/users/users.routes.js';
import { UnauthorizedError } from '../src/shared/errors/app-error.js';
import { signAccessToken } from '../src/shared/security/jwt.js';

const TEST_SECRET = 'flowforge-users-routes-test-secret-32-chars-min';
const TEST_ORIGIN = 'http://localhost:5173';
const VALID_USER_ID = 'e80f8489-f209-468f-b225-24a129b234dd';

function createUsersTestApp(options?: { userExists?: boolean }) {
  const now = new Date('2026-12-15T12:00:00.000Z');
  const getCurrentUser = vi.fn(async (userId: string) => {
    if (options?.userExists === false) {
      throw new UnauthorizedError('Authentication is required.');
    }
    return {
      id: userId,
      name: 'FlowForge User',
      email: 'user@flowforge.dev',
      avatarUrl: null,
      createdAt: now,
      updatedAt: now,
    };
  });

  const controller = createUsersController({
    usersService: { getCurrentUser },
  });
  const usersRouter = createUsersRouter({
    controller,
    authenticateMiddleware: createAuthenticateMiddleware(TEST_SECRET),
  });

  const app = createApp({
    usersRouter,
    cors: createCorsOptions(TEST_ORIGIN),
    trustProxy: false,
  });

  return { app, getCurrentUser };
}

describe('GET /api/v1/users/me', () => {
  it('returns 200 with safe user profile for valid Bearer JWT', async () => {
    const { app, getCurrentUser } = createUsersTestApp();
    const { token } = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });

    const response = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(getCurrentUser).toHaveBeenCalledWith(VALID_USER_ID);
    expect(response.body.meta?.requestId).toBeTruthy();
    expect(response.body.data?.user).toMatchObject({
      id: VALID_USER_ID,
      name: 'FlowForge User',
      email: 'user@flowforge.dev',
      avatarUrl: null,
    });
    expect(response.body.data?.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(response.body)).not.toContain('passwordHash');
  });

  it('rejects unauthenticated requests with 401 UNAUTHORIZED', async () => {
    const { app, getCurrentUser } = createUsersTestApp();

    const missingAuth = await request(app).get('/api/v1/users/me');
    expect(missingAuth.status).toBe(401);
    expect(missingAuth.body.error?.code).toBe('UNAUTHORIZED');
    expect(missingAuth.body.error?.requestId).toBeTruthy();

    const invalidAuth = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(invalidAuth.status).toBe(401);
    expect(invalidAuth.body.error?.code).toBe('UNAUTHORIZED');
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it('rejects requests when authenticated user no longer exists', async () => {
    const { app } = createUsersTestApp({ userExists: false });
    const { token } = await signAccessToken(VALID_USER_ID, { secret: TEST_SECRET });

    const response = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error?.code).toBe('UNAUTHORIZED');
  });
});
