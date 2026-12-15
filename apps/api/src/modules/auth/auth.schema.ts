import { z } from 'zod';
import {
  emailSchema,
  nameSchema,
  passwordPolicySchema,
} from '../../shared/validation/user-fields.js';

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordPolicySchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Password is required.')
    .max(128, 'Password must be at most 128 characters.'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
