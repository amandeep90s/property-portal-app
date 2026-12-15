import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { assertLocalDatabase, runPrisma } from "./local-db.mjs";
import {
  parseDemoListingCount,
  renderDemoSeedSql,
  validateDemoPassword,
} from "./demo-seed-config.mjs";

assertLocalDatabase();
const listingCount = parseDemoListingCount(process.env.DEMO_LISTING_COUNT);
const generatedPassword = process.env.DEMO_ACCOUNT_PASSWORD === undefined;
const password = validateDemoPassword(
  generatedPassword
    ? randomBytes(24).toString("base64url")
    : process.env.DEMO_ACCOUNT_PASSWORD,
);
const requireApiDependency = createRequire(
  new URL("../../../apps/api/package.json", import.meta.url),
);
const argon2 = requireApiDependency("argon2");
const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
runPrisma(["db", "execute", "--file", "prisma/seed.sql"]);
const demoSeedSql = readFileSync(
  fileURLToPath(new URL("../prisma/seed-demo.sql", import.meta.url)),
  "utf8",
);
runPrisma(["db", "execute", "--stdin"], {
  input: renderDemoSeedSql(demoSeedSql, listingCount, passwordHash),
});
console.log(
  "Local demo accounts: demo-owner@example.test, demo-dealer@example.test, demo-unverified-owner@example.test, demo-customer@example.test, demo-provider@example.test, demo-unverified-provider@example.test. Demo seller 033 is enabled if it exists.",
);
if (generatedPassword) {
  console.log(`Generated demo account password (shown once): ${password}`);
} else {
  console.log("Demo accounts use the supplied DEMO_ACCOUNT_PASSWORD.");
}
