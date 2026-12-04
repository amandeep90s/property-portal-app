ALTER TABLE "refresh_tokens" ADD COLUMN "is_admin_mfa" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "admin_login_limits" (
  "identity_hash" CHAR(64) NOT NULL,
  "attempts" INTEGER NOT NULL,
  "window_start" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "admin_login_limits_pkey" PRIMARY KEY ("identity_hash")
);
CREATE INDEX "admin_login_limits_window_start_idx" ON "admin_login_limits"("window_start");

CREATE FUNCTION "revoke_sessions_on_admin_role_change"() RETURNS trigger AS $$
DECLARE
  affected_user UUID;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW."role" <> 'ADMIN' THEN RETURN NEW; END IF;
    affected_user := NEW."user_id";
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD."role" = 'ADMIN' THEN
      PERFORM 1 FROM "users" WHERE "id" = OLD."user_id" FOR UPDATE;
      UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
      WHERE "user_id" = OLD."user_id" AND "revoked_at" IS NULL;
    END IF;
    IF NEW."role" = 'ADMIN' THEN
      PERFORM 1 FROM "users" WHERE "id" = NEW."user_id" FOR UPDATE;
      UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
      WHERE "user_id" = NEW."user_id" AND "revoked_at" IS NULL;
    END IF;
    RETURN NEW;
  ELSE
    IF OLD."role" <> 'ADMIN' THEN RETURN OLD; END IF;
    affected_user := OLD."user_id";
  END IF;
  PERFORM 1 FROM "users" WHERE "id" = affected_user FOR UPDATE;
  UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
  WHERE "user_id" = affected_user AND "revoked_at" IS NULL;
  IF TG_OP = 'INSERT' THEN RETURN NEW; ELSE RETURN OLD; END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_role_sessions_insert"
AFTER INSERT ON "user_roles" FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_role_change"();
CREATE TRIGGER "admin_role_sessions_delete"
AFTER DELETE ON "user_roles" FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_role_change"();
CREATE TRIGGER "admin_role_sessions_update"
AFTER UPDATE OF "user_id", "role" ON "user_roles"
FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_role_change"();

CREATE FUNCTION "revoke_sessions_on_admin_mfa_change"() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' OR OLD."secret_ciphertext" IS DISTINCT FROM NEW."secret_ciphertext"
    OR OLD."enabled_at" IS DISTINCT FROM NEW."enabled_at" THEN
    UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
    WHERE "user_id" = OLD."user_id" AND "is_admin_mfa" = true AND "revoked_at" IS NULL;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_mfa_sessions_update"
AFTER UPDATE OF "secret_ciphertext", "enabled_at" ON "admin_mfa_credentials"
FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_mfa_change"();
CREATE TRIGGER "admin_mfa_sessions_delete"
AFTER DELETE ON "admin_mfa_credentials"
FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_mfa_change"();

CREATE FUNCTION "revoke_sessions_on_admin_account_change"() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IS DISTINCT FROM NEW."status"
    OR OLD."email_verified_at" IS DISTINCT FROM NEW."email_verified_at"
    OR OLD."password_hash" IS DISTINCT FROM NEW."password_hash" THEN
    UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
    WHERE "user_id" = NEW."id" AND "is_admin_mfa" = true AND "revoked_at" IS NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_account_sessions_update"
AFTER UPDATE OF "status", "email_verified_at", "password_hash" ON "users"
FOR EACH ROW EXECUTE FUNCTION "revoke_sessions_on_admin_account_change"();
