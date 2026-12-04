import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { Prisma, createPrismaClient } from "@repo/db";
import { adminPermissionPredicate } from "@/modules/admin/admin-authorization.js";
import { PrismaAdminAccessRepository } from "@/modules/admin/repositories/prisma-admin-access.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "enforces current sessions, permissions, expiry and city scope in SQL",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const userId = randomUUID();
    const sessionId = randomUUID();
    const principal = { userId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${userId}::uuid, 'ADMIN')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_mfa_credentials" ("user_id", "secret_ciphertext", "enabled_at", "updated_at")
        VALUES (${userId}::uuid, 'test', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_mfa", "expires_at")
        VALUES (${sessionId}::uuid, ${userId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          const repository = new PrismaAdminAccessRepository({ client: tx });
          expect(await repository.findActiveGrants(principal)).toHaveLength(1);
          expect((await repository.findActiveGrants(principal))[0].permission).toBeNull();

          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by", "expires_at")
        VALUES
          (${randomUUID()}::uuid, ${userId}::uuid, 'SELLER_VERIFICATION', 'CITY', 'IN', 'PB', 'Pathankot',
            ${userId}::uuid, statement_timestamp() + INTERVAL '1 hour'),
          (${randomUUID()}::uuid, ${userId}::uuid, 'SELLER_VERIFICATION', 'CITY', 'IN', 'PB', 'Amritsar',
            ${userId}::uuid, statement_timestamp() - INTERVAL '1 second'),
          (${randomUUID()}::uuid, ${userId}::uuid, 'BILLING', 'GLOBAL', 'IN', NULL, NULL,
            ${userId}::uuid, NULL)
      `;
          const city = {
            countryCode: Prisma.sql`target."country_code"`,
            stateCode: Prisma.sql`target."state_code"`,
            cityName: Prisma.sql`target."city_name"`,
          };
          const cityQuery = (permission) =>
            tx.$queryRaw(Prisma.sql`
        SELECT target."city_name" AS city
        FROM (VALUES ('IN', 'PB', 'Pathankot'), ('IN', 'PB', 'Amritsar'),
          ('IN', 'HP', 'Pathankot'), ('US', 'PB', 'Pathankot'))
          AS target("country_code", "state_code", "city_name")
        WHERE ${adminPermissionPredicate(principal, permission, city)}
      `);
          expect(await cityQuery("SELLER_VERIFICATION")).toEqual([{ city: "Pathankot" }]);
          expect(await cityQuery("BILLING")).toEqual([]);
          expect(await repository.findActiveGrants(principal)).toHaveLength(1);
          const globalQuery = () =>
            tx.$queryRaw(Prisma.sql`
        SELECT 1 AS allowed WHERE ${adminPermissionPredicate(principal, "USER_SUPPORT")}
      `);
          expect(await globalQuery()).toEqual([]);
          const cityOnlyGlobalQuery = await tx.$queryRaw(Prisma.sql`
        SELECT 1 AS allowed WHERE ${adminPermissionPredicate(principal, "SELLER_VERIFICATION")}
      `);
          expect(cityOnlyGlobalQuery).toEqual([]);
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${randomUUID()}::uuid, ${userId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${userId}::uuid)
      `;
          expect(await globalQuery()).toEqual([{ allowed: 1 }]);
          expect(await cityQuery("USER_SUPPORT")).toHaveLength(4);
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "user_id" = ${userId}::uuid AND "permission" = 'SELLER_VERIFICATION'
      `;
          expect(await cityQuery("SELLER_VERIFICATION")).toEqual([]);
          await tx.$executeRaw`
        UPDATE "admin_mfa_credentials" SET "enabled_at" = NULL WHERE "user_id" = ${userId}::uuid
      `;
          expect(await globalQuery()).toEqual([]);
          expect(await repository.findActiveGrants(principal)).toEqual([]);
          await tx.$executeRaw`
        UPDATE "admin_mfa_credentials" SET "enabled_at" = statement_timestamp() WHERE "user_id" = ${userId}::uuid
      `;
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = NULL, "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${sessionId}::uuid
      `;
          expect(await globalQuery()).toEqual([]);
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = statement_timestamp(),
          "expires_at" = statement_timestamp() + INTERVAL '15 minutes'
        WHERE "id" = ${sessionId}::uuid
      `;
          expect(await cityQuery("SELLER_VERIFICATION")).toEqual([]);
          expect(await repository.findActiveGrants(principal)).toEqual([]);
          await tx.$executeRaw`
        DELETE FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN'
      `;
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = NULL WHERE "id" = ${sessionId}::uuid
      `;
          expect(await globalQuery()).toEqual([]);
          expect(await repository.findActiveGrants(principal)).toEqual([]);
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
