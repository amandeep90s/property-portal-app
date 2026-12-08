import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";

const databaseRoot = fileURLToPath(new URL("../", import.meta.url));
config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

export function assertLocalDatabase({ destructive = false } = {}) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString)
    throw new Error("DATABASE_URL is required for local database commands.");
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Local database commands are disabled when NODE_ENV=production.",
    );
  }
  if (destructive && process.env.CONFIRM_LOCAL_DB_RESET !== "1") {
    throw new Error(
      "Reset is destructive. Set CONFIRM_LOCAL_DB_RESET=1 to reset a loopback development database.",
    );
  }

  let hostname;
  try {
    hostname = new URL(connectionString).hostname.toLowerCase();
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL.");
  }

  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)) {
    throw new Error(
      `Refusing a local database command for host "${hostname}". Use a loopback PostgreSQL URL.`,
    );
  }
}

export function runPrisma(args, { input } = {}) {
  const result = spawnSync("pnpm", ["exec", "prisma", ...args], {
    cwd: databaseRoot,
    env: process.env,
    stdio: input === undefined ? "inherit" : ["pipe", "inherit", "inherit"],
    ...(input === undefined ? {} : { input }),
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
