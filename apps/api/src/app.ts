import cookieParser from 'cookie-parser';
import cors, { type CorsOptions } from 'cors';
import express, { type Request, type Response, type Router } from 'express';
import type { RateLimitRequestHandler } from 'express-rate-limit';
import helmet from 'helmet';
import { corsOptions } from './config/cors.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { errorHandler, sanitizeLogMessage } from './middleware/error-handler.js';
import { notFoundHandler } from './middleware/not-found.js';
import { apiRateLimiter } from './middleware/rate-limit.js';
import { requestIdMiddleware } from './middleware/request-id.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createUsersRouter } from './modules/users/users.routes.js';

export interface CreateAppOptions {
  authRouter?: Router;
  usersRouter?: Router;
  cors?: CorsOptions;
  apiLimiter?: RateLimitRequestHandler;
  trustProxy?: boolean | number;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', options.trustProxy ?? env.TRUST_PROXY);

  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(cors(options.cors ?? corsOptions));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  // Health checks stay outside the general API rate limiter so platform probes are never throttled.
  app.get('/api/v1/health', async (req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
        meta: {
          requestId: req.requestId,
        },
      });
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Database health check failed:', {
        requestId: req.requestId,
        message: sanitizeLogMessage(rawMessage),
      });
      res.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database connection is unavailable.',
          requestId: req.requestId,
        },
      });
    }
  });

  app.use('/api/v1', options.apiLimiter ?? apiRateLimiter);
  app.use('/api/v1/auth', options.authRouter ?? createAuthRouter());
  app.use('/api/v1/users', options.usersRouter ?? createUsersRouter());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
