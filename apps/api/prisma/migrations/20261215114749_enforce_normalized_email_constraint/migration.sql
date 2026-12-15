-- Safely normalize any existing emails before enforcing database-level normalization
UPDATE "users"
SET "email" = LOWER(BTRIM("email"))
WHERE "email" <> LOWER(BTRIM("email"));

-- Enforce normalized lowercase/trimmed emails so the existing UNIQUE index guarantees case-insensitive uniqueness
ALTER TABLE "users"
ADD CONSTRAINT "users_email_normalized_check"
CHECK ("email" = LOWER(BTRIM("email")));
