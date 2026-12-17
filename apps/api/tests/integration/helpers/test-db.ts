import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { prisma } from '../../../src/lib/prisma.js';
import { normalizeEmail } from '../../../src/shared/validation/user-fields.js';
import { assertSafeTestDatabaseUrl, EXPECTED_TEST_DATABASE_NAME } from '../setup.js';

export const testPrisma: PrismaClient = prisma;

/**
 * Verifies both static environment configuration and the live PostgreSQL catalog name
 * before any integration test executes database writes.
 */
export async function assertConnectedToTestDatabase(): Promise<void> {
  assertSafeTestDatabaseUrl(process.env.TEST_DATABASE_URL, 'TEST_DATABASE_URL');
  assertSafeTestDatabaseUrl(process.env.DATABASE_URL, 'DATABASE_URL');

  const rows = await testPrisma.$queryRaw<Array<{ db: string }>>`
    SELECT current_database() AS db
  `;
  const activeDb = rows[0]?.db;

  if (activeDb !== EXPECTED_TEST_DATABASE_NAME) {
    throw new Error(
      `[integration-safety] Refusing to run against database "${activeDb ?? 'unknown'}"; expected "${EXPECTED_TEST_DATABASE_NAME}".`,
    );
  }
}

export async function disconnectTestDatabase(): Promise<void> {
  await testPrisma.$disconnect();
}

export interface ScopedTestTracker {
  createUniqueEmail: (prefix?: string) => string;
  trackUserId: (userId: string) => void;
  trackEmail: (email: string) => void;
  cleanup: () => Promise<void>;
}

/**
 * Tracks exact user IDs and unique test emails created by an individual test
 * so cleanup never touches unrelated rows or seeded accounts.
 */
export function createScopedTestTracker(): ScopedTestTracker {
  const userIds = new Set<string>();
  const emails = new Set<string>();

  function createUniqueEmail(prefix = 'it'): string {
    const email = `${prefix}-${randomUUID()}@test.flowforge.local`;
    emails.add(email);
    return email;
  }

  function trackUserId(userId: string): void {
    userIds.add(userId);
  }

  function trackEmail(email: string): void {
    emails.add(normalizeEmail(email));
  }

  async function cleanup(): Promise<void> {
    const trackedIds = [...userIds];
    const trackedEmails = [...emails];

    if (trackedIds.length === 0 && trackedEmails.length === 0) {
      return;
    }

    if (trackedEmails.length > 0) {
      const usersByEmail = await testPrisma.user.findMany({
        where: { email: { in: trackedEmails } },
        select: { id: true },
      });
      for (const user of usersByEmail) {
        userIds.add(user.id);
      }
    }

    const allTrackedIds = [...userIds];
    if (allTrackedIds.length > 0) {
      await testPrisma.refreshSession.deleteMany({
        where: { userId: { in: allTrackedIds } },
      });
      await testPrisma.user.deleteMany({
        where: { id: { in: allTrackedIds } },
      });
    }

    userIds.clear();
    emails.clear();
  }

  return {
    createUniqueEmail,
    trackUserId,
    trackEmail,
    cleanup,
  };
}
