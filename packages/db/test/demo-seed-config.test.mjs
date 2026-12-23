import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  parseDemoListingCount,
  renderDemoSeedSql,
  validateDemoPassword,
} from "../scripts/demo-seed-config.mjs";

const hash = "$argon2id$v=19$m=65536,t=3,p=4$c2FsdA$aGFzaA";
const template = "BEGIN;\n-- DEMO_LISTING_COUNT\n-- DEMO_PASSWORD_HASH\nCOMMIT;";

test("demo viewing requests use the API time-window contract and repair seeded rows", () => {
  const sql = readFileSync(
    fileURLToPath(new URL("../prisma/seed-demo.sql", import.meta.url)),
    "utf8",
  );
  const viewingRequestsInsert = sql.slice(
    sql.indexOf("INSERT INTO viewing_requests ("),
    sql.indexOf("CREATE TEMP TABLE seed_demo_services"),
  );

  assert.match(viewingRequestsInsert, /'startAt'/);
  assert.match(viewingRequestsInsert, /'endAt'/);
  assert.doesNotMatch(viewingRequestsInsert, /'start',/);
  assert.doesNotMatch(viewingRequestsInsert, /'end',/);
  assert.match(viewingRequestsInsert, /ON CONFLICT \(id\) DO UPDATE SET\s+requested_time_windows = EXCLUDED\.requested_time_windows/);
});

test("uses a useful default and accepts bounded demo listing counts", () => {
  assert.equal(parseDemoListingCount(undefined), 24);
  assert.equal(parseDemoListingCount("1"), 1);
  assert.equal(parseDemoListingCount("500"), 500);
});

test("rejects invalid demo listing counts", () => {
  for (const value of [
    "",
    "  ",
    "0",
    "501",
    "-1",
    "1.5",
    "1; DROP TABLE users",
  ]) {
    assert.throws(() => parseDemoListingCount(value), /DEMO_LISTING_COUNT/);
  }
});

test("renders a validated count into exactly one SQL marker", () => {
  assert.equal(
    renderDemoSeedSql(template, 32, hash),
    `BEGIN;\nSELECT set_config('app.demo_listing_count', '32', true);\nSELECT set_config('app.demo_password_hash', '${hash}', true);\nCOMMIT;`,
  );
  assert.throws(
    () => renderDemoSeedSql(`${template}\n-- DEMO_LISTING_COUNT`, 2, hash),
    /exactly one/,
  );
  assert.throws(
    () => renderDemoSeedSql(template, 501, hash),
    /between 1 and 500/,
  );
  assert.throws(
    () => renderDemoSeedSql(`${template}\n-- DEMO_PASSWORD_HASH`, 2, hash),
    /exactly one/,
  );
  assert.throws(
    () => renderDemoSeedSql(template, 2, `${hash}'; DROP TABLE users; --`),
    /Argon2id/,
  );
});

test("validates supplied demo passwords against the registration length limits", () => {
  assert.equal(validateDemoPassword("x".repeat(12)), "x".repeat(12));
  assert.equal(validateDemoPassword("x".repeat(128)), "x".repeat(128));
  for (const password of [undefined, "", "x".repeat(11), "x".repeat(129)]) {
    assert.throws(() => validateDemoPassword(password), /12 to 128/);
  }
});
