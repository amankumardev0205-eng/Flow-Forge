import { describe, expect, it } from 'vitest';
import { updateProfileSchema } from '../src/modules/users/users.schema.js';

describe('updateProfileSchema', () => {
  it('accepts valid trimmed name and https avatarUrl updates', () => {
    const parsed = updateProfileSchema.parse({
      name: '  Elena Rostova  ',
      avatarUrl: 'https://cdn.example.com/avatars/elena.png',
    });

    expect(parsed).toEqual({
      name: 'Elena Rostova',
      avatarUrl: 'https://cdn.example.com/avatars/elena.png',
    });
  });

  it('accepts null avatarUrl to clear an avatar', () => {
    const parsed = updateProfileSchema.parse({ avatarUrl: null });
    expect(parsed).toEqual({ avatarUrl: null });
  });

  it('rejects empty payloads with no updatable fields', () => {
    const result = updateProfileSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it('rejects unsafe, empty, or overlong avatar URLs and invalid names', () => {
    expect(updateProfileSchema.safeParse({ avatarUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ avatarUrl: 'data:text/plain,hello' }).success).toBe(
      false,
    );
    expect(updateProfileSchema.safeParse({ avatarUrl: 'ftp://example.com/a.png' }).success).toBe(
      false,
    );
    expect(updateProfileSchema.safeParse({ avatarUrl: '' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ avatarUrl: 'not-a-url' }).success).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        avatarUrl: `https://example.com/${'a'.repeat(500)}`,
      }).success,
    ).toBe(false);
    expect(updateProfileSchema.safeParse({ name: 'X' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: 'X'.repeat(81) }).success).toBe(false);
  });
});
