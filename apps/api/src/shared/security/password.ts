import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';

/**
 * Explicit OWASP-recommended Argon2id parameters for interactive logins:
 * 19 MiB memory cost, 2 iterations, 1 lane of parallelism.
 */
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

export const MAX_PASSWORD_INPUT_LENGTH = 1024;

let dummyHashPromise: Promise<string> | null = null;

function getDummyArgon2Hash(): Promise<string> {
  if (!dummyHashPromise) {
    dummyHashPromise = argon2
      .hash(randomBytes(32).toString('hex'), ARGON2_OPTIONS)
      .catch((error: unknown) => {
        // Clear cached rejection so subsequent attempts can recover cleanly.
        dummyHashPromise = null;
        throw error;
      });
  }
  return dummyHashPromise;
}

export async function hashPassword(password: string): Promise<string> {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string.');
  }

  if (password.length > MAX_PASSWORD_INPUT_LENGTH) {
    throw new Error(`Password must not exceed ${MAX_PASSWORD_INPUT_LENGTH} characters.`);
  }

  return argon2.hash(password, ARGON2_OPTIONS);
}

/**
 * Executes a full Argon2id verification against an unguessable runtime dummy hash
 * so unknown users and unusable seeded accounts incur the same timing cost.
 */
export async function verifyDummyPassword(candidatePassword: string): Promise<boolean> {
  if (
    typeof candidatePassword !== 'string' ||
    candidatePassword.length === 0 ||
    candidatePassword.length > MAX_PASSWORD_INPUT_LENGTH
  ) {
    return false;
  }

  try {
    const dummyHash = await getDummyArgon2Hash();
    await argon2.verify(dummyHash, candidatePassword);
  } catch {
    // Ignore errors and always fail closed.
  }

  return false;
}

export async function verifyPassword(
  passwordHash: string | null | undefined,
  candidatePassword: string,
): Promise<boolean> {
  if (
    typeof candidatePassword !== 'string' ||
    candidatePassword.length === 0 ||
    candidatePassword.length > MAX_PASSWORD_INPUT_LENGTH
  ) {
    return false;
  }

  if (typeof passwordHash !== 'string' || !passwordHash.startsWith('$argon2id$')) {
    return verifyDummyPassword(candidatePassword);
  }

  try {
    return await argon2.verify(passwordHash, candidatePassword);
  } catch {
    return verifyDummyPassword(candidatePassword);
  }
}
