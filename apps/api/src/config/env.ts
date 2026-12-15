import 'dotenv/config';
import { parseEnv, type EnvConfig } from './env-schema.js';

let cachedEnv: EnvConfig;
try {
  cachedEnv = parseEnv(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Invalid environment configuration');
  process.exit(1);
}

export const env = cachedEnv;
