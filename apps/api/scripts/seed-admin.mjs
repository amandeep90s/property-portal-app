import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import {
  readAdminSeedConfig,
  renderAdminSeedSql,
} from "../../../packages/db/scripts/admin-seed-config.mjs";
import {
  assertLocalDatabase,
  runPrisma,
} from "../../../packages/db/scripts/local-db.mjs";

assertLocalDatabase();
const config = readAdminSeedConfig(process.env);
const userId = randomUUID();
const scopeId = randomUUID();
const auditId = randomUUID();
const requireApiDependency = createRequire(
  new URL("../package.json", import.meta.url),
);
const argon2 = requireApiDependency("argon2");
const passwordHash = await argon2.hash(config.password, {
  type: argon2.argon2id,
});
const seedTemplate = readFileSync(
  new URL("../../../packages/db/prisma/seed-admin.sql", import.meta.url),
  "utf8",
);
const seedSql = renderAdminSeedSql(seedTemplate, {
  userId,
  scopeId,
  auditId,
  email: config.email,
  passwordHash,
  grantorEmail: config.grantorEmail,
  permission: config.permission,
  scopeType: config.scopeType,
  countryCode: config.countryCode,
  stateCode: config.stateCode,
  cityName: config.cityName,
});

runPrisma(["db", "execute", "--stdin"], { input: seedSql });

console.log("Admin seed completed. Sign in using the configured email address and password.");
