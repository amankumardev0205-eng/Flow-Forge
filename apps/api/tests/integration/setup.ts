const ALLOWED_PROTOCOLS = new Set(['postgresql:', 'postgres:']);
const ALLOWED_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'postgres']);
export const EXPECTED_TEST_DATABASE_NAME = 'flowforge_test';

export const INTEGRATION_TEST_CLIENT_URL = 'http://localhost:5173';
export const INTEGRATION_TEST_JWT_SECRET =
  'flowforge-integration-test-jwt-secret-at-least-32-chars';

/**
 * Validates that a connection string points to the dedicated local `flowforge_test` database.
 * Fails closed so integration tests can never target development, staging, or production DBs.
 */
export function assertSafeTestDatabaseUrl(rawUrl: string | undefined, envVarName: string): string {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    throw new Error(
      `[integration-safety] ${envVarName} is required and must point to the dedicated "${EXPECTED_TEST_DATABASE_NAME}" PostgreSQL database.`,
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`[integration-safety] ${envVarName} is not a valid URL.`);
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new Error(
      `[integration-safety] ${envVarName} must use postgresql:// or postgres:// (received "${parsed.protocol}").`,
    );
  }

  const normalizedHost = parsed.hostname.toLowerCase();
  if (!ALLOWED_LOCAL_HOSTS.has(normalizedHost)) {
    throw new Error(
      `[integration-safety] ${envVarName} host "${parsed.hostname}" is not a permitted local/test host.`,
    );
  }

  const pathSegments = parsed.pathname.replace(/^\/+/, '').split('/');
  const dbName = pathSegments[0] ?? '';
  if (
    pathSegments.length !== 1 ||
    !dbName.endsWith('_test') ||
    dbName !== EXPECTED_TEST_DATABASE_NAME
  ) {
    throw new Error(
      `[integration-safety] ${envVarName} database "${parsed.pathname}" is unsafe; pathname must target only "/${EXPECTED_TEST_DATABASE_NAME}" ending with "_test".`,
    );
  }

  const schemaParam = parsed.searchParams.get('schema');
  if (schemaParam !== null && schemaParam !== 'public') {
    throw new Error(
      `[integration-safety] ${envVarName} schema "${schemaParam}" is unsafe; only absent or "public" is permitted.`,
    );
  }

  return parsed.toString();
}

function configureIntegrationTestEnvironment(): void {
  const safeTestDatabaseUrl = assertSafeTestDatabaseUrl(
    process.env.TEST_DATABASE_URL,
    'TEST_DATABASE_URL',
  );

  // Assign validated test values before any application or Prisma module loads dotenv/config.
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = safeTestDatabaseUrl;
  process.env.PORT = '4000';
  process.env.CLIENT_URL = INTEGRATION_TEST_CLIENT_URL;
  process.env.TRUST_PROXY = 'false';
  process.env.JWT_ACCESS_SECRET = INTEGRATION_TEST_JWT_SECRET;
  process.env.ACCESS_TOKEN_TTL = '15m';
  process.env.REFRESH_TOKEN_TTL_DAYS = '30';
  process.env.COOKIE_SECURE = 'false';
  process.env.COOKIE_SAME_SITE = 'lax';
}

configureIntegrationTestEnvironment();
