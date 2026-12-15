import type { EnvConfig } from './env-schema.js';

let cachedEnv: EnvConfig | null = null;

/**
 * Resolves validated runtime env lazily so middleware factories remain unit-testable
 * with explicit inputs even when startup .env is absent.
 */
export async function getLazyEnv(): Promise<EnvConfig> {
  if (!cachedEnv) {
    const { env } = await import('./env.js');
    cachedEnv = env;
  }

  return cachedEnv;
}
