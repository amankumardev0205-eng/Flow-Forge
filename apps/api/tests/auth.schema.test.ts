import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../src/modules/auth/auth.schema.js';
import {
  emailSchema,
  normalizeEmail,
  passwordPolicySchema,
} from '../src/shared/validation/user-fields.js';

describe('email normalization', () => {
  it('trims whitespace and lowercases email addresses', () => {
    expect(normalizeEmail('  Alex.Morgan@FlowForge.IO  ')).toBe('alex.morgan@flowforge.io');
    expect(emailSchema.parse('  USER+tag@Example.COM ')).toBe('user+tag@example.com');
  });

  it('rejects empty, whitespace-only, invalid, or overly long email addresses', () => {
    expect(emailSchema.safeParse('').success).toBe(false);
    expect(emailSchema.safeParse('   ').success).toBe(false);
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
    const overlong = `${'a'.repeat(245)}@example.com`;
    expect(emailSchema.safeParse(overlong).success).toBe(false);
  });
});

describe('password policy', () => {
  it('accepts strong passwords meeting length and character requirements', () => {
    expect(passwordPolicySchema.safeParse('StrongPass1').success).toBe(true);
    expect(passwordPolicySchema.safeParse('FlowForge!2026').success).toBe(true);
  });

  it('rejects weak passwords missing length, uppercase, lowercase, or digits', () => {
    expect(passwordPolicySchema.safeParse('Short1A').success).toBe(false);
    expect(passwordPolicySchema.safeParse('alllowercase1').success).toBe(false);
    expect(passwordPolicySchema.safeParse('ALLUPPERCASE1').success).toBe(false);
    expect(passwordPolicySchema.safeParse('NoNumbersHere').success).toBe(false);
    expect(passwordPolicySchema.safeParse(`Aa1${'x'.repeat(126)}`).success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('validates and normalizes registration payloads', () => {
    const parsed = registerSchema.parse({
      name: '  Aman Singh  ',
      email: '  Aman@FlowForge.Dev ',
      password: 'Password123',
    });

    expect(parsed).toEqual({
      name: 'Aman Singh',
      email: 'aman@flowforge.dev',
      password: 'Password123',
    });
  });

  it('rejects short, whitespace-only, or overly long names and weak passwords', () => {
    expect(
      registerSchema.safeParse({
        name: 'A',
        email: 'aman@flowforge.dev',
        password: 'Password123',
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: '   ',
        email: 'aman@flowforge.dev',
        password: 'Password123',
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: 'A'.repeat(81),
        email: 'aman@flowforge.dev',
        password: 'Password123',
      }).success,
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: 'Aman Singh',
        email: 'aman@flowforge.dev',
        password: 'weak',
      }).success,
    ).toBe(false);
  });
});

describe('loginSchema', () => {
  it('normalizes email and requires a non-empty password without registration complexity rules', () => {
    const parsed = loginSchema.parse({
      email: '  Demo@FlowForge.Local ',
      password: 'legacy-password',
    });

    expect(parsed).toEqual({
      email: 'demo@flowforge.local',
      password: 'legacy-password',
    });
  });

  it('rejects empty password, overly long password, or invalid email', () => {
    expect(loginSchema.safeParse({ email: 'bad', password: 'secret' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'a'.repeat(129) }).success).toBe(
      false,
    );
  });
});
