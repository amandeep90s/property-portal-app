import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "admin email codes expire, are replaced and can be consumed only once",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const userId = randomUUID();
    const email = `${userId}@example.test`;
    const passwordHash = "integration-test-password-hash";
    const rollback = new Error("rollback fixtures");

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "email", "password_hash", "status", "email_verified_at", "updated_at")
        VALUES (${userId}::uuid, ${email}, ${passwordHash}, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${userId}::uuid, 'ADMIN')`;
          const repository = new PrismaAuthRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          const expiry = new Date(Date.now() + 60_000);
          await repository.replaceAdminLoginCode(userId, email, passwordHash, "a".repeat(64), expiry);
          await repository.replaceAdminLoginCode(userId, email, passwordHash, "b".repeat(64), expiry);
          const createSession = (codeHash) =>
            repository.createAdminSession(
              userId,
              randomUUID(),
              randomUUID(),
              email,
              passwordHash,
              codeHash,
              expiry,
              expiry,
            );
          await expect(createSession("a".repeat(64))).rejects.toMatchObject({ code: "SESSION_INVALID" });
          await createSession("b".repeat(64));
          await expect(createSession("b".repeat(64))).rejects.toMatchObject({ code: "SESSION_INVALID" });

          await repository.replaceAdminLoginCode(
            userId,
            email,
            passwordHash,
            "c".repeat(64),
            new Date(Date.now() - 1_000),
          );
          await expect(createSession("c".repeat(64))).rejects.toMatchObject({ code: "SESSION_INVALID" });

          await repository.replaceAdminLoginCode(userId, email, passwordHash, "d".repeat(64), expiry);
          await tx.$executeRaw`UPDATE "users" SET "status" = 'SUSPENDED' WHERE "id" = ${userId}::uuid`;
          await tx.$executeRaw`UPDATE "users" SET "status" = 'ACTIVE' WHERE "id" = ${userId}::uuid`;
          await expect(createSession("d".repeat(64))).rejects.toMatchObject({ code: "SESSION_INVALID" });

          await repository.replaceAdminLoginCode(userId, email, passwordHash, "e".repeat(64), expiry);
          await tx.$executeRaw`DELETE FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN'`;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${userId}::uuid, 'ADMIN')`;
          await expect(createSession("e".repeat(64))).rejects.toMatchObject({ code: "SESSION_INVALID" });
          throw rollback;
        },
        { timeout: 30_000 },
      );
      throw new Error("Test transaction unexpectedly committed");
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      await client.$disconnect();
    }
  },
  40_000,
);
