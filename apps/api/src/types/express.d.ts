import 'express';

export interface AuthenticatedContext {
  userId: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthenticatedContext;
    }
  }
}
