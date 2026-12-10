import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { generateSecret, generateURI } from "otplib";
import { encryptAdminMfaSecret } from "../dist/auth/admin-mfa-crypto.js";
import {
  readAdminSeedConfig,
  renderAdminSeedSql,
} from "../../../packages/db/scripts/admin-seed-config.mjs";
import {
  assertLocalDatabase,
  runPrisma,
} from "../../../packages/db/scripts/local-db.mjs";

assertLocalDatabase();
if (!process.stdout.isTTY) {
  throw new Error(
    "Run the admin seed from an interactive terminal to protect its one-time authenticator URI.",
  );
}
const config = readAdminSeedConfig(process.env);
const userId = randomUUID();
const scopeId = randomUUID();
const auditId = randomUUID();
const totpSecret = generateSecret();
const mfaCiphertext = encryptAdminMfaSecret(
  userId,
  totpSecret,
  config.encryptionKey,
);
const authenticatorUri = generateURI({
  issuer: "Property Portal",
  label: config.email,
  secret: totpSecret,
});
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
  mfaCiphertext,
  grantorEmail: config.grantorEmail,
  permission: config.permission,
  scopeType: config.scopeType,
  countryCode: config.countryCode,
  stateCode: config.stateCode,
  cityName: config.cityName,
});

runPrisma(["db", "execute", "--stdin"], { input: seedSql });

console.log(
  "Admin seed completed. Add this URI to a private authenticator app now:",
);
console.log(authenticatorUri);
console.log(
  "Treat the URI as a secret. Do not save it to files, logs, or screenshots; clear the terminal after enrollment.",
);
