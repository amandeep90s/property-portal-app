CREATE TABLE "admin_login_codes" (
  "user_id" UUID NOT NULL PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
  "code_hash" CHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL
);

CREATE FUNCTION "revoke_admin_sessions_on_email_change"() RETURNS trigger AS $$
BEGIN
  IF OLD."email" IS DISTINCT FROM NEW."email" THEN
    UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
    WHERE "user_id" = NEW."id" AND "is_admin_session" = true AND "revoked_at" IS NULL;
    DELETE FROM "admin_login_codes" WHERE "user_id" = NEW."id";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_email_sessions_update"
AFTER UPDATE OF "email" ON "users"
FOR EACH ROW EXECUTE FUNCTION "revoke_admin_sessions_on_email_change"();

CREATE FUNCTION "invalidate_admin_login_code_on_account_change"() RETURNS trigger AS $$
BEGIN
  IF OLD."status" IS DISTINCT FROM NEW."status"
    OR OLD."email_verified_at" IS DISTINCT FROM NEW."email_verified_at"
    OR OLD."password_hash" IS DISTINCT FROM NEW."password_hash" THEN
    DELETE FROM "admin_login_codes" WHERE "user_id" = NEW."id";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_login_code_account_update"
AFTER UPDATE OF "status", "email_verified_at", "password_hash" ON "users"
FOR EACH ROW EXECUTE FUNCTION "invalidate_admin_login_code_on_account_change"();

CREATE FUNCTION "invalidate_admin_login_code_on_role_change"() RETURNS trigger AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    DELETE FROM "admin_login_codes" WHERE "user_id" = OLD."user_id";
  END IF;
  IF TG_OP <> 'DELETE' THEN
    DELETE FROM "admin_login_codes" WHERE "user_id" = NEW."user_id";
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "admin_login_code_role_change"
AFTER INSERT OR UPDATE OR DELETE ON "user_roles"
FOR EACH ROW EXECUTE FUNCTION "invalidate_admin_login_code_on_role_change"();
