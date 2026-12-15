export interface ValidationIssue {
  field: string;
  message: string;
}

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: ValidationIssue[];
  readonly isOperational = true;

  constructor(statusCode: number, code: string, message: string, details?: ValidationIssue[]) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    if (details && details.length > 0) {
      this.details = details;
    }
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request.', code = 'BAD_REQUEST', details?: ValidationIssue[]) {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication is required.', code = 'UNAUTHORIZED') {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.', code = 'FORBIDDEN') {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', code = 'NOT_FOUND') {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists.', code = 'CONFLICT') {
    super(409, code, message);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(
    message = 'Request could not be processed.',
    code = 'UNPROCESSABLE_ENTITY',
    details?: ValidationIssue[],
  ) {
    super(422, code, message, details);
  }
}

export class TooManyRequestsError extends AppError {
  constructor(
    message = 'Too many requests. Please try again later.',
    code = 'RATE_LIMIT_EXCEEDED',
  ) {
    super(429, code, message);
  }
}
