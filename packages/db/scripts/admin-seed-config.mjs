const adminPermissions = new Set([
  "USER_SUPPORT",
  "LISTING_MODERATION",
  "SELLER_VERIFICATION",
  "PRIVACY_REVIEW",
  "BILLING",
  "CONFIGURATION",
  "AUDIT_READ",
]);
const adminSeedConfigMarker = "-- ADMIN_SEED_CONFIG";

function requiredValue(env, name) {
  const value = env[name];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${name} is required.`);
  }
  return value.trim();
}

function normalizeEmail(value, name) {
  const email = requiredValue({ [name]: value }, name).toLowerCase();
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`${name} must be a valid email address.`);
  }
  return email;
}

function optionalValue(env, name) {
  return typeof env[name] === "string" ? env[name].trim() : "";
}

export function readAdminSeedConfig(env) {
  const email = normalizeEmail(env.ADMIN_SEED_EMAIL, "ADMIN_SEED_EMAIL");
  const grantorEmail = normalizeEmail(
    env.ADMIN_SEED_GRANTOR_EMAIL,
    "ADMIN_SEED_GRANTOR_EMAIL",
  );
  const password = env.ADMIN_SEED_PASSWORD;
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error(
      "ADMIN_SEED_PASSWORD must contain 12 to 128 characters.",
    );
  }
  if (email === grantorEmail) {
    throw new Error(
      "ADMIN_SEED_GRANTOR_EMAIL must identify a separate existing operator account.",
    );
  }

  const permission = optionalValue(env, "ADMIN_SEED_PERMISSION") || "ALL";
  if (permission !== "ALL" && !adminPermissions.has(permission)) {
    throw new Error(
      "ADMIN_SEED_PERMISSION must be ALL or a supported admin permission.",
    );
  }
  const scopeType = optionalValue(env, "ADMIN_SEED_SCOPE_TYPE") || "GLOBAL";
  if (scopeType !== "GLOBAL" && scopeType !== "CITY") {
    throw new Error("ADMIN_SEED_SCOPE_TYPE must be GLOBAL or CITY.");
  }
  if (permission === "USER_SUPPORT" && scopeType !== "GLOBAL") {
    throw new Error("USER_SUPPORT requires GLOBAL scope.");
  }
  if (permission === "ALL" && scopeType !== "GLOBAL") {
    throw new Error("ALL permissions require GLOBAL scope.");
  }

  const countryCode = optionalValue(env, "ADMIN_SEED_COUNTRY_CODE");
  const stateCode = optionalValue(env, "ADMIN_SEED_STATE_CODE");
  const cityName = optionalValue(env, "ADMIN_SEED_CITY_NAME");
  if (scopeType === "CITY") {
    if (!/^[A-Za-z]{2}$/.test(countryCode)) {
      throw new Error(
        "ADMIN_SEED_COUNTRY_CODE must be a two-letter code for CITY scope.",
      );
    }
    if (stateCode.length === 0 || stateCode.length > 12) {
      throw new Error(
        "ADMIN_SEED_STATE_CODE is required and must be at most 12 characters for CITY scope.",
      );
    }
    if (cityName.length === 0 || cityName.length > 120) {
      throw new Error(
        "ADMIN_SEED_CITY_NAME is required and must be at most 120 characters for CITY scope.",
      );
    }
  } else if (countryCode || stateCode || cityName) {
    throw new Error(
      "CITY scope fields must be empty when ADMIN_SEED_SCOPE_TYPE is GLOBAL.",
    );
  }

  return {
    email,
    password,
    grantorEmail,
    permission,
    scopeType,
    countryCode: scopeType === "CITY" ? countryCode.toUpperCase() : "",
    stateCode: scopeType === "CITY" ? stateCode : "",
    cityName: scopeType === "CITY" ? cityName : "",
  };
}

function sqlLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function renderAdminSeedSql(template, values) {
  if (template.split(adminSeedConfigMarker).length !== 2) {
    throw new Error(
      "Admin seed SQL must contain exactly one configuration marker.",
    );
  }
  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(values.userId)) {
    throw new Error("Admin seed user ID must be a UUID.");
  }
  if (!uuidPattern.test(values.scopeId)) {
    throw new Error("Admin seed scope ID must be a UUID.");
  }
  if (!uuidPattern.test(values.auditId)) {
    throw new Error("Admin seed audit ID must be a UUID.");
  }
  if (!/^\$argon2id\$[a-zA-Z0-9$=,+/.-]+$/.test(values.passwordHash)) {
    throw new Error("Admin seed password must be an Argon2id hash.");
  }
  const settings = {
    "app.admin_seed_user_id": values.userId,
    "app.admin_seed_scope_id": values.scopeId,
    "app.admin_seed_audit_id": values.auditId,
    "app.admin_seed_email": values.email,
    "app.admin_seed_password_hash": values.passwordHash,
    "app.admin_seed_grantor_email": values.grantorEmail,
    "app.admin_seed_permission": values.permission,
    "app.admin_seed_scope_type": values.scopeType,
    "app.admin_seed_country_code": values.countryCode,
    "app.admin_seed_state_code": values.stateCode,
    "app.admin_seed_city_name": values.cityName,
  };
  const configurationSql = Object.entries(settings)
    .map(
      ([name, value]) =>
        `SELECT set_config('${name}', ${sqlLiteral(value)}, true);`,
    )
    .join("\n");

  return template.replace(adminSeedConfigMarker, configurationSql);
}
