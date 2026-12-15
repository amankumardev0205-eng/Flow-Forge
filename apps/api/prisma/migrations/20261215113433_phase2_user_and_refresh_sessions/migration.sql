-- AlterTable: add columns safely before enforcing NOT NULL on existing rows
ALTER TABLE "users"
ADD COLUMN "avatarUrl" TEXT,
ADD COLUMN "name" TEXT,
ADD COLUMN "passwordHash" TEXT;

-- Backfill existing Phase 0 rows without creating a usable/known password
UPDATE "users"
SET
  "name" = COALESCE("name", 'FlowForge Demo'),
  "passwordHash" = COALESCE(
    "passwordHash",
    '!seeded-unusable-' || md5(random()::text || clock_timestamp()::text || "id"::text)
  )
WHERE "name" IS NULL OR "passwordHash" IS NULL;

-- Enforce required columns after backfill
ALTER TABLE "users"
ALTER COLUMN "name" SET NOT NULL,
ALTER COLUMN "passwordHash" SET NOT NULL;

-- CreateTable
CREATE TABLE "refresh_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "revokedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMPTZ(6),

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_tokenHash_key" ON "refresh_sessions"("tokenHash");

-- CreateIndex
CREATE INDEX "refresh_sessions_userId_revokedAt_idx" ON "refresh_sessions"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "refresh_sessions_expiresAt_idx" ON "refresh_sessions"("expiresAt");

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
