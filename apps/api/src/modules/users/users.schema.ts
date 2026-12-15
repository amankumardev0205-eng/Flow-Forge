import { z } from 'zod';
import { avatarUrlSchema, nameSchema } from '../../shared/validation/user-fields.js';

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    avatarUrl: avatarUrlSchema.nullable().optional(),
  })
  .refine((data) => data.name !== undefined || data.avatarUrl !== undefined, {
    message: 'At least one profile field must be provided.',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
