import { z } from 'zod';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required.')
  .max(254, 'Email must be at most 254 characters.')
  .email('Please enter a valid email address.')
  .transform((value) => normalizeEmail(value));

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters.')
  .max(80, 'Name must be at most 80 characters.');

export const passwordPolicySchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be at most 128 characters.')
  .refine((value) => /[a-z]/.test(value), 'Password must include at least one lowercase letter.')
  .refine((value) => /[A-Z]/.test(value), 'Password must include at least one uppercase letter.')
  .refine((value) => /\d/.test(value), 'Password must include at least one number.');

export const avatarUrlSchema = z
  .string()
  .trim()
  .max(512, 'Avatar URL must be at most 512 characters.')
  .url('Avatar URL must be a valid URL.')
  .refine((value) => /^https?:\/\//i.test(value), 'Avatar URL must use http or https.');
