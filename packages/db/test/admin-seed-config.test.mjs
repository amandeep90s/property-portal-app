import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  readAdminSeedConfig,
  renderAdminSeedSql,
} from "../scripts/admin-seed-config.mjs";

function validEnvironment(overrides = {}) {
  return {
    ADMIN_SEED_EMAIL: "Admin@example.test",
    ADMIN_SEED_PASSWORD: "a-secure-local-password",
    ADMIN_SEED_GRANTOR_EMAIL: "operator@example.test",
    ADMIN_SEED_PERMISSION: "USER_SUPPORT",
    ADMIN_SEED_SCOPE_TYPE: "GLOBAL",
    ...overrides,
  };
}

test("admin seed config normalizes account emails and requires explicit grants", () => {
  const config = readAdminSeedConfig(validEnvironment());

  assert.equal(config.email, "admin@example.test");
  assert.equal(config.grantorEmail, "operator@example.test");
  assert.equal(config.permission, "USER_SUPPORT");
  assert.equal(config.scopeType, "GLOBAL");
  assert.equal(config.countryCode, "");
  assert.equal(config.cityName, "");
});

test("admin seed defaults to all global permissions and preserves restricted overrides", () => {
  const config = readAdminSeedConfig(validEnvironment({
    ADMIN_SEED_PERMISSION: "",
    ADMIN_SEED_SCOPE_TYPE: "",
  }));
  assert.equal(config.permission, "ALL");
  assert.equal(config.scopeType, "GLOBAL");
  const missingConfig = readAdminSeedConfig(validEnvironment({
    ADMIN_SEED_PERMISSION: undefined,
    ADMIN_SEED_SCOPE_TYPE: undefined,
  }));
  assert.equal(missingConfig.permission, "ALL");
  assert.equal(missingConfig.scopeType, "GLOBAL");
  assert.throws(
    () => readAdminSeedConfig(validEnvironment({
      ADMIN_SEED_PERMISSION: "ALL",
      ADMIN_SEED_SCOPE_TYPE: "CITY",
    })),
    /ALL permissions require GLOBAL scope/,
  );
});

test("admin seed config requires complete city scope and rejects mixed global scope", () => {
  assert.throws(
    () =>
      readAdminSeedConfig(
        validEnvironment({
          ADMIN_SEED_PERMISSION: "LISTING_MODERATION",
          ADMIN_SEED_SCOPE_TYPE: "CITY",
        }),
      ),
    /ADMIN_SEED_COUNTRY_CODE/,
  );

  const cityConfig = readAdminSeedConfig(
    validEnvironment({
      ADMIN_SEED_PERMISSION: "LISTING_MODERATION",
      ADMIN_SEED_SCOPE_TYPE: "CITY",
      ADMIN_SEED_COUNTRY_CODE: "in",
      ADMIN_SEED_STATE_CODE: "PB",
      ADMIN_SEED_CITY_NAME: "Pathankot",
    }),
  );
  assert.equal(cityConfig.countryCode, "IN");
  assert.equal(cityConfig.cityName, "Pathankot");

  assert.throws(
    () =>
      readAdminSeedConfig(
        validEnvironment({
          ADMIN_SEED_PERMISSION: "USER_SUPPORT",
          ADMIN_SEED_SCOPE_TYPE: "CITY",
          ADMIN_SEED_COUNTRY_CODE: "IN",
          ADMIN_SEED_STATE_CODE: "PB",
          ADMIN_SEED_CITY_NAME: "Pathankot",
        }),
      ),
    /USER_SUPPORT requires GLOBAL scope/,
  );

  assert.throws(
    () =>
      readAdminSeedConfig(
        validEnvironment({ ADMIN_SEED_CITY_NAME: "Pathankot" }),
      ),
    /CITY scope fields must be empty/,
  );
});

test("admin seed config rejects weak passwords, missing operators, and invalid permissions", () => {
  assert.throws(
    () =>
      readAdminSeedConfig(validEnvironment({ ADMIN_SEED_PASSWORD: "short" })),
    /12 to 128 characters/,
  );
  assert.throws(
    () =>
      readAdminSeedConfig(
        validEnvironment({ ADMIN_SEED_GRANTOR_EMAIL: "" }),
      ),
    /ADMIN_SEED_GRANTOR_EMAIL is required/,
  );
  assert.throws(
    () =>
      readAdminSeedConfig(
        validEnvironment({ ADMIN_SEED_PERMISSION: "ADMIN" }),
      ),
    /supported admin permission/,
  );
});

test("admin bootstrap audit insert supplies its required ID", () => {
  const sql = readFileSync(
    new URL("../prisma/seed-admin.sql", import.meta.url),
    "utf8",
  );
  const auditInsert = sql.match(
    /INSERT INTO "audit_logs" \(([\s\S]*?)\) VALUES \(([\s\S]*?)\);/,
  );

  assert.ok(auditInsert);
  assert.match(auditInsert[1], /^\s*"id",/);
  assert.match(auditInsert[2], /^\s*audit_id,/);
});

test("admin seed SQL safely quotes values and validates generated credentials", () => {
  const template = "BEGIN;\n-- ADMIN_SEED_CONFIG\nCOMMIT;";
  const sql = renderAdminSeedSql(template, {
    userId: "11111111-1111-4111-8111-111111111111",
    scopeId: "22222222-2222-4222-8222-222222222222",
    auditId: "33333333-3333-4333-8333-333333333333",
    email: "admin'o@example.test",
    passwordHash: "$argon2id$v=19$m=65536,t=3,p=4$hash",
    grantorEmail: "operator@example.test",
    permission: "USER_SUPPORT",
    scopeType: "GLOBAL",
    countryCode: "",
    stateCode: "",
    cityName: "",
  });

  assert.match(sql, /admin''o@example\.test/);
  assert.match(sql, /app\.admin_seed_audit_id/);
  assert.equal((sql.match(/set_config\(/g) ?? []).length, 11);
  assert.throws(
    () =>
      renderAdminSeedSql(template, {
        userId: "invalid",
      }),
    /Admin seed user ID must be a UUID/,
  );
});
