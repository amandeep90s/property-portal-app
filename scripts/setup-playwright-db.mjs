import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { validateDemoPassword } from "../packages/db/scripts/demo-seed-config.mjs";

const databaseUrl = process.env.PLAYWRIGHT_TEST_DATABASE_URL;
let database;
try {
  database = new URL(databaseUrl);
} catch {
  throw new Error("PLAYWRIGHT_TEST_DATABASE_URL must be a PostgreSQL URL.");
}

if (
  !["postgres:", "postgresql:"].includes(database.protocol) ||
  !["localhost", "127.0.0.1", "::1", "[::1]"].includes(database.hostname) ||
  !/^\/[^/]+_(playwright|e2e)$/.test(decodeURIComponent(database.pathname)) ||
  [...database.searchParams.keys()].some((key) => ["host", "hostaddr", "dbname", "service"].includes(key.toLowerCase()))
) {
  throw new Error("Use a local disposable database ending in _playwright or _e2e without connection overrides.");
}

validateDemoPassword(process.env.DEMO_ACCOUNT_PASSWORD);

const root = fileURLToPath(new URL("../", import.meta.url));
const env = { ...process.env, DATABASE_URL: databaseUrl };
for (const script of ["db:setup", "db:seed:demo"]) {
  const result = spawnSync(process.execPath, ["--run", script], {
    cwd: root,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("Playwright database setup and demo seed completed.");
