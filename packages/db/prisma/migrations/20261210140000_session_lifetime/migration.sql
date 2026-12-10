ALTER TABLE "refresh_tokens" ADD COLUMN "absolute_expires_at" TIMESTAMPTZ(6);

UPDATE "refresh_tokens"
SET "absolute_expires_at" = "expires_at", "revoked_at" = COALESCE("revoked_at", CURRENT_TIMESTAMP);

ALTER TABLE "refresh_tokens" ALTER COLUMN "absolute_expires_at" SET NOT NULL;
ALTER TABLE "refresh_tokens" ALTER COLUMN "absolute_expires_at" SET DEFAULT (CURRENT_TIMESTAMP + INTERVAL '30 days');
