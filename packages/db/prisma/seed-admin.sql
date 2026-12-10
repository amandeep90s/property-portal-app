BEGIN;
-- ADMIN_SEED_CONFIG

DO $seed_admin$
DECLARE
  admin_id UUID := current_setting('app.admin_seed_user_id')::UUID;
  scope_id UUID := current_setting('app.admin_seed_scope_id')::UUID;
  audit_id UUID := current_setting('app.admin_seed_audit_id')::UUID;
  admin_email TEXT := current_setting('app.admin_seed_email');
  grantor_email TEXT := current_setting('app.admin_seed_grantor_email');
  grantor_id UUID;
  permission_value "admin_permission" := current_setting('app.admin_seed_permission')::"admin_permission";
  scope_type_value "admin_scope_type" := current_setting('app.admin_seed_scope_type')::"admin_scope_type";
  country_code_value TEXT := NULLIF(current_setting('app.admin_seed_country_code'), '');
  state_code_value TEXT := NULLIF(current_setting('app.admin_seed_state_code'), '');
  city_name_value TEXT := NULLIF(current_setting('app.admin_seed_city_name'), '');
BEGIN
  IF EXISTS (SELECT 1 FROM "users" WHERE LOWER("email") = admin_email) THEN
    RAISE EXCEPTION 'An account with ADMIN_SEED_EMAIL already exists; refusing to overwrite it';
  END IF;

  SELECT "id" INTO grantor_id
  FROM "users"
  WHERE LOWER("email") = grantor_email
    AND "status" = 'ACTIVE'
    AND "email_verified_at" IS NOT NULL
    AND "deleted_at" IS NULL
  FOR UPDATE;

  IF grantor_id IS NULL THEN
    RAISE EXCEPTION 'ADMIN_SEED_GRANTOR_EMAIL must identify an existing active, verified account';
  END IF;

  INSERT INTO "users" (
    "id",
    "email",
    "password_hash",
    "status",
    "email_verified_at",
    "created_at",
    "updated_at"
  ) VALUES (
    admin_id,
    admin_email,
    current_setting('app.admin_seed_password_hash'),
    'ACTIVE',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  );

  INSERT INTO "admin_mfa_credentials" (
    "user_id",
    "secret_ciphertext",
    "enabled_at",
    "created_at",
    "updated_at"
  ) VALUES (
    admin_id,
    current_setting('app.admin_seed_mfa_ciphertext'),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
  );

  INSERT INTO "user_roles" ("user_id", "role")
  VALUES (admin_id, 'ADMIN');

  INSERT INTO "admin_access_scopes" (
    "id",
    "user_id",
    "permission",
    "scope_type",
    "country_code",
    "state_code",
    "city_name",
    "granted_by",
    "expires_at"
  ) VALUES (
    scope_id,
    admin_id,
    permission_value,
    scope_type_value,
    country_code_value,
    state_code_value,
    city_name_value,
    grantor_id,
    NULL
  );

  INSERT INTO "audit_logs" (
    "id",
    "actor_user_id",
    "action",
    "entity_type",
    "entity_id",
    "metadata"
  ) VALUES (
    audit_id,
    grantor_id,
    'ADMIN_USER_BOOTSTRAPPED',
    'USER',
    admin_id,
    jsonb_build_object(
      'email', admin_email,
      'permission', permission_value,
      'scopeType', scope_type_value,
      'countryCode', country_code_value,
      'stateCode', state_code_value,
      'cityName', city_name_value
    )
  );
END;
$seed_admin$;

COMMIT;
