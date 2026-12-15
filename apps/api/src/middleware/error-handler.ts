import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError, BadRequestError } from '../shared/errors/app-error.js';
import { mapPrismaError } from '../shared/errors/prisma-error.js';

interface BodyParserSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
}

function isMalformedJsonError(error: unknown): error is BodyParserSyntaxError {
  return (
    error instanceof SyntaxError &&
    'type' in error &&
    (error as BodyParserSyntaxError).type === 'entity.parse.failed'
  );
}

export function sanitizeLogMessage(message: string): string {
  return message
    .replace(/:\/\/[^/\s@]+@/g, '://***@')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 500);
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    _next(error);
    return;
  }

  const requestId = req.requestId;

  if (isMalformedJsonError(error)) {
    const badJson = new BadRequestError('Malformed JSON request body.', 'INVALID_JSON');
    res.status(badJson.statusCode).json({
      error: {
        code: badJson.code,
        message: badJson.message,
        requestId,
      },
    });
    return;
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : 'body',
      message: issue.message,
    }));
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Please check the submitted fields.',
        details,
        requestId,
      },
    });
    return;
  }

  const prismaMapped = mapPrismaError(error);
  if (prismaMapped) {
    res.status(prismaMapped.statusCode).json({
      error: {
        code: prismaMapped.code,
        message: prismaMapped.message,
        requestId,
      },
    });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
        requestId,
      },
    });
    return;
  }

  const errorName = error instanceof Error ? error.name : 'UnknownError';
  const rawMessage = error instanceof Error ? error.message : 'Unknown error';
  console.error('Unhandled API error:', {
    requestId,
    method: req.method,
    path: req.path,
    name: errorName,
    message: sanitizeLogMessage(rawMessage),
  });

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      requestId,
    },
  });
}
