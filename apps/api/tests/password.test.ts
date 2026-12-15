import argon2 from 'argon2';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ARGON2_OPTIONS,
  MAX_PASSWORD_INPUT_LENGTH,
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from '../src/shared/security/password.js';

describe('password utilities (Argon2id)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
  });

  it('generates valid Argon2id PHC hashes with explicit parameters and unique salts', async () => {
    const hash1 = await hashPassword('FlowForge#2026');
    const hash2 = await hashPassword('FlowForge#2026');

    expect(hash1.startsWith('$argon2id$v=19$')).toBe(true);
    expect(hash1).toContain(
      `m=${ARGON2_OPTIONS.memoryCost},t=${ARGON2_OPTIONS.timeCost},p=${ARGON2_OPTIONS.parallelism}`,
    );
    expect(hash1).not.toBe(hash2);
  });

  it('rejects empty or excessively long passwords in hashPassword without running Argon2', async () => {
    const hashSpy = vi.spyOn(argon2, 'hash');

    await expect(hashPassword('')).rejects.toThrow();
    await expect(hashPassword('a'.repeat(MAX_PASSWORD_INPUT_LENGTH + 1))).rejects.toThrow();
    expect(hashSpy).not.toHaveBeenCalled();
  });

  it('verifies matching passwords and fails closed for wrong or oversized candidate passwords', async () => {
    const hash = await hashPassword('CorrectHorseBattery9');

    await expect(verifyPassword(hash, 'CorrectHorseBattery9')).resolves.toBe(true);
    await expect(verifyPassword(hash, 'correcthorsebattery9')).resolves.toBe(false);
    await expect(verifyPassword(hash, 'WrongPassword1')).resolves.toBe(false);
    await expect(verifyPassword(hash, '')).resolves.toBe(false);

    const verifySpy = vi.spyOn(argon2, 'verify');
    await expect(verifyPassword(hash, 'a'.repeat(MAX_PASSWORD_INPUT_LENGTH + 1))).resolves.toBe(
      false,
    );
    await expect(
      verifyPassword(
        '!seeded-unusable-0123456789abcdef',
        'a'.repeat(MAX_PASSWORD_INPUT_LENGTH + 1),
      ),
    ).resolves.toBe(false);
    expect(verifySpy).not.toHaveBeenCalled();
  });

  it('routes legacy !seeded-unusable hashes to dummy Argon2id verification without passing them to argon2.verify', async () => {
    const verifySpy = vi.spyOn(argon2, 'verify');
    const dashLegacyHash = '!seeded-unusable-0123456789abcdef0123456789abcdef';
    const dollarLegacyHash = '!seeded-unusable$abcdef0123456789$deadbeefcafebabe';

    await expect(verifyPassword(dashLegacyHash, 'anything')).resolves.toBe(false);
    await expect(verifyPassword(dollarLegacyHash, 'anything')).resolves.toBe(false);

    expect(verifySpy).toHaveBeenCalledTimes(2);
    for (const [storedHashArg] of verifySpy.mock.calls) {
      expect(storedHashArg).not.toBe(dashLegacyHash);
      expect(storedHashArg).not.toBe(dollarLegacyHash);
      expect(storedHashArg.startsWith('$argon2id$v=19$')).toBe(true);
      expect(storedHashArg).toContain(
        `m=${ARGON2_OPTIONS.memoryCost},t=${ARGON2_OPTIONS.timeCost},p=${ARGON2_OPTIONS.parallelism}`,
      );
    }
  });

  it('fails safely without throwing on malformed, non-Argon2id, or missing hashes', async () => {
    await expect(verifyPassword('$2b$10$abcdefghijklmnopqrstuv', 'secret')).resolves.toBe(false);
    await expect(verifyPassword('$argon2i$v=19$m=19456,t=2,p=1$abc$def', 'secret')).resolves.toBe(
      false,
    );
    await expect(verifyPassword('$argon2id$malformed-hash', 'secret')).resolves.toBe(false);
    await expect(verifyPassword('', 'secret')).resolves.toBe(false);
    await expect(verifyPassword(null, 'secret')).resolves.toBe(false);
    await expect(verifyPassword(undefined, 'secret')).resolves.toBe(false);
  });

  it('invokes Argon2id verification during dummy-hash check and shares concurrent initialization', async () => {
    vi.resetModules();
    const freshArgon2 = (await import('argon2')).default;
    const hashSpy = vi.spyOn(freshArgon2, 'hash');
    const verifySpy = vi.spyOn(freshArgon2, 'verify');
    const freshPasswordModule = await import('../src/shared/security/password.js');

    const results = await Promise.all([
      freshPasswordModule.verifyDummyPassword('CandidateOne1'),
      freshPasswordModule.verifyDummyPassword('CandidateTwo2'),
    ]);

    expect(results).toEqual([false, false]);
    expect(hashSpy).toHaveBeenCalledTimes(1);
    expect(verifySpy).toHaveBeenCalledTimes(2);
    for (const [dummyArg] of verifySpy.mock.calls) {
      expect(dummyArg.startsWith('$argon2id$v=19$')).toBe(true);
    }
  });

  it('clears a failed dummy-hash initialization so subsequent attempts recover and retry', async () => {
    vi.resetModules();
    const freshArgon2 = (await import('argon2')).default;
    const hashSpy = vi.spyOn(freshArgon2, 'hash').mockRejectedValueOnce(new Error('Transient OOM'));
    const verifySpy = vi.spyOn(freshArgon2, 'verify');
    const freshPasswordModule = await import('../src/shared/security/password.js');

    await expect(freshPasswordModule.verifyDummyPassword('CandidateOne1')).resolves.toBe(false);
    expect(verifySpy).not.toHaveBeenCalled();

    await expect(freshPasswordModule.verifyDummyPassword('CandidateOne1')).resolves.toBe(false);
    expect(hashSpy).toHaveBeenCalledTimes(2);
    expect(verifySpy).toHaveBeenCalledTimes(1);
  });

  it('exposes standalone verifyDummyPassword that fails closed', async () => {
    const verifySpy = vi.spyOn(argon2, 'verify');
    await expect(verifyDummyPassword('AnyCandidatePassword1')).resolves.toBe(false);
    expect(verifySpy).toHaveBeenCalledTimes(1);
  });
});
