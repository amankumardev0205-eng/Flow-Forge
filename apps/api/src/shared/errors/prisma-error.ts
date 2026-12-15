import { Prisma } from '@prisma/client';
import { AppError, BadRequestError, ConflictError, NotFoundError } from './app-error.js';

export function mapPrismaError(error: unknown): AppError | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }

  switch (error.code) {
    case 'P2002':
      return new ConflictError('A record with this unique value already exists.');
    case 'P2025':
      return new NotFoundError('Requested resource was not found.');
    case 'P2003':
      return new BadRequestError('Referenced resource does not exist.', 'INVALID_REFERENCE');
    case 'P2000':
    case 'P2004':
    case 'P2005':
    case 'P2006':
      return new BadRequestError('Invalid field value provided.', 'VALIDATION_ERROR');
    default:
      return null;
  }
}
