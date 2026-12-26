import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { createPrismaClient } from "@repo/db";

const apiRoot = fileURLToPath(new URL("..", import.meta.url));
const dbRoot = fileURLToPath(new URL("../../../packages/db/", import.meta.url));
const envPath = fileURLToPath(new URL("../../../.env", import.meta.url));
const integrationEnvNames = [
  "ADMIN_AUTH_INTEGRATION_DATABASE_URL",
  "DEMO_SEED_INTEGRATION_DATABASE_URL",
  "ENQUIRY_INTEGRATION_DATABASE_URL",
  "GOODS_DRAFT_INTEGRATION_DATABASE_URL",
  "LISTING_DRAFT_INTEGRATION_DATABASE_URL",
  "LISTING_LIFECYCLE_INTEGRATION_DATABASE_URL",
  "PHONE_VERIFICATION_INTEGRATION_DATABASE_URL",
  "REVIEWS_INTEGRATION_DATABASE_URL",
  "SERVICE_ENQUIRIES_INTEGRATION_DATABASE_URL",
  "SERVICES_INTEGRATION_DATABASE_URL",
];
const loopbackHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

try {
  process.loadEnvFile(envPath);
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const jestArgs = [
  "--experimental-vm-modules",
  "./node_modules/jest/bin/jest.js",
  "--runInBand",
  ...process.argv.slice(2),
];

function runJest(env = process.env) {
  try {
    execFileSync(process.execPath, jestArgs, {
      cwd: apiRoot,
      env,
      stdio: "inherit",
    });
    return 0;
  } catch (error) {
    if (typeof error.status === "number") return error.status;
    throw error;
  }
}

function quoteIdentifier(value) {
  return `"${value.replaceAll('"', '""')}"`;
}

async function resetDatabase(maintenanceUrl, databaseName) {
  const client = createPrismaClient(maintenanceUrl);
  try {
    await client.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${quoteIdentifier(databaseName)} WITH (FORCE)`);
    await client.$executeRawUnsafe(`CREATE DATABASE ${quoteIdentifier(databaseName)}`);
  } finally {
    await client.$disconnect();
  }
}

async function dropDatabase(maintenanceUrl, databaseName) {
  const client = createPrismaClient(maintenanceUrl);
  try {
    await client.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${quoteIdentifier(databaseName)} WITH (FORCE)`);
  } finally {
    await client.$disconnect();
  }
}

function deriveTestDatabaseUrl() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to create an API test database when NODE_ENV=production.");
  }
  const explicitTestUrl = process.env.API_TEST_DATABASE_URL?.trim();
  const baseValue = explicitTestUrl || process.env.DATABASE_URL?.trim();
  if (!baseValue) {
    throw new Error(
      "DATABASE_URL (or API_TEST_DATABASE_URL) is required to provision the disposable API test database, " +
        "or set all ten *_INTEGRATION_DATABASE_URL variables to explicit disposable databases.",
    );
  }

  let baseUrl;
  try {
    baseUrl = new URL(baseValue);
  } catch {
    throw new Error("DATABASE_URL/API_TEST_DATABASE_URL must be a valid PostgreSQL URL.");
  }
  if (!loopbackHosts.has(baseUrl.hostname.toLowerCase())) {
    throw new Error(
      `Refusing to create/drop an API test database on non-loopback host "${baseUrl.hostname}". ` +
        "Use loopback DATABASE_URL/API_TEST_DATABASE_URL, or provide all ten explicit integration database URLs.",
    );
  }

  const baseDatabaseName = decodeURIComponent(baseUrl.pathname.replace(/^\/+/, ""));
  if (!baseDatabaseName || !/^[A-Za-z0-9_]+$/.test(baseDatabaseName)) {
    throw new Error("The test database name must contain only letters, numbers and underscores.");
  }
  const databaseName = explicitTestUrl
    ? baseDatabaseName
    : baseDatabaseName.endsWith("_api_test")
      ? baseDatabaseName
      : `${baseDatabaseName}_api_test`;
  if (databaseName.length > 63) {
    throw new Error("The derived test database name exceeds PostgreSQL's 63-character limit.");
  }

  const testUrl = new URL(baseValue);
  testUrl.pathname = `/${databaseName}`;
  return { testUrl: testUrl.toString(), databaseName };
}

const explicitIntegrationSettings = integrationEnvNames.map((name) => process.env[name]?.trim());
const configuredCount = explicitIntegrationSettings.filter(Boolean).length;

if (configuredCount === integrationEnvNames.length) {
  console.log("API tests: using all ten configured *_INTEGRATION_DATABASE_URL values.");
  process.exitCode = runJest();
} else if (configuredCount > 0) {
  throw new Error(
    `Partial integration database configuration found (${configuredCount}/${integrationEnvNames.length}). ` +
      "Set all ten *_INTEGRATION_DATABASE_URL variables, or unset them so pnpm test provisions a disposable database.",
  );
} else {
  const { testUrl, databaseName } = deriveTestDatabaseUrl();
  const maintenanceUrl = new URL(testUrl);
  maintenanceUrl.pathname = "/postgres";
  maintenanceUrl.search = "";
  const provisionedEnv = {
    ...process.env,
    ...Object.fromEntries(integrationEnvNames.map((name) => [name, testUrl])),
  };

  console.log(`API tests: resetting disposable database "${databaseName}" and applying migrations.`);
  await resetDatabase(maintenanceUrl.toString(), databaseName);
  let exitCode = 0;
  try {
    execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
      cwd: dbRoot,
      env: { ...process.env, DATABASE_URL: testUrl },
      stdio: "inherit",
    });
    exitCode = runJest(provisionedEnv);
  } catch (error) {
    if (typeof error.status === "number") {
      exitCode = error.status;
    } else {
      throw error;
    }
  } finally {
    try {
      await dropDatabase(maintenanceUrl.toString(), databaseName);
      console.log(`API tests: removed disposable database "${databaseName}".`);
    } catch (error) {
      console.error("API tests: failed to remove disposable database:", error);
      if (exitCode === 0) exitCode = 1;
    }
  }
  process.exitCode = exitCode;
}
