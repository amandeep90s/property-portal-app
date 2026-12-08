import assert from "node:assert/strict";
import test from "node:test";
import {
  parseDemoListingCount,
  renderDemoSeedSql,
} from "../scripts/demo-seed-config.mjs";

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
    renderDemoSeedSql("BEGIN;\n-- DEMO_LISTING_COUNT\nCOMMIT;", 32),
    "BEGIN;\nSELECT set_config('app.demo_listing_count', '32', true);\nCOMMIT;",
  );
  assert.throws(
    () => renderDemoSeedSql("-- DEMO_LISTING_COUNT\n-- DEMO_LISTING_COUNT", 2),
    /exactly one/,
  );
  assert.throws(
    () => renderDemoSeedSql("-- DEMO_LISTING_COUNT", 501),
    /between 1 and 500/,
  );
});
