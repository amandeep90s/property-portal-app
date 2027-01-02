import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "./generated/prisma/client.js";

config({
  path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  quiet: true,
});

function readPoolInt(name: string, min: number, max: number): number | undefined {
  const raw = process.env[name]?.trim();
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return parsed;
}

export function createPrismaClient(connectionString: string): PrismaClient {
  const max = readPoolInt("DB_POOL_MAX", 1, 200);
  const idleTimeoutMillis = readPoolInt("DB_POOL_IDLE_TIMEOUT_MS", 1_000, 600_000);
  const connectionTimeoutMillis = readPoolInt("DB_POOL_CONNECTION_TIMEOUT_MS", 500, 60_000);

  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString,
      options: "-c timezone=UTC",
      ...(max !== undefined ? { max } : {}),
      ...(idleTimeoutMillis !== undefined ? { idleTimeoutMillis } : {}),
      ...(connectionTimeoutMillis !== undefined ? { connectionTimeoutMillis } : {}),
    }),
  });
}
