import assert from "node:assert/strict";
import test from "node:test";
import { assertLocalDatabase } from "../scripts/local-db.mjs";

function withEnvironment(values, callback) {
  const original = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  Object.assign(process.env, values);
  try {
    callback();
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("allows loopback development databases and requires reset confirmation", () => {
  withEnvironment(
    {
      DATABASE_URL: "postgresql://dev:dev@localhost:5432/property_portal",
      NODE_ENV: "development",
      CONFIRM_LOCAL_DB_RESET: "",
    },
    () => {
      assert.doesNotThrow(() => assertLocalDatabase());
      assert.throws(
        () => assertLocalDatabase({ destructive: true }),
        /CONFIRM_LOCAL_DB_RESET/,
      );
      process.env.CONFIRM_LOCAL_DB_RESET = "1";
      assert.doesNotThrow(() => assertLocalDatabase({ destructive: true }));
    },
  );
});

test("rejects remote and production database targets", () => {
  withEnvironment(
    {
      DATABASE_URL: "postgresql://dev:dev@db.example.test:5432/property_portal",
      NODE_ENV: "development",
      CONFIRM_LOCAL_DB_RESET: "1",
    },
    () => assert.throws(() => assertLocalDatabase(), /loopback PostgreSQL URL/),
  );

  withEnvironment(
    {
      DATABASE_URL: "postgresql://dev:dev@localhost:5432/property_portal",
      NODE_ENV: "production",
      CONFIRM_LOCAL_DB_RESET: "1",
    },
    () => assert.throws(() => assertLocalDatabase(), /NODE_ENV=production/),
  );
});
