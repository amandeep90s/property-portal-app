import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrivacyRequestsRepository } from "@/privacy/privacy-requests.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "scopes privacy request reads and audits request lifecycle changes",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const userId = randomUUID();
    const otherUserId = randomUUID();
    const sessionId = randomUUID();
    const grantId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherUserId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')`;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true,
          statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${adminId}::uuid)
      `;
          const repository = new PrivacyRequestsRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          const created = await repository.create(userId, { requestType: "ACCESS" });
          expect((await repository.listMine(userId, { page: 1, pageSize: 20 })).map((row) => row.id)).toEqual([
            created.id,
          ]);
          expect(await repository.listMine(otherUserId, { page: 1, pageSize: 20 })).toEqual([]);
          expect(
            (await repository.listAdmin(principal, { page: 1, pageSize: 20, status: "OPEN" })).map((row) => row.id),
          ).toEqual([created.id]);

          const inReview = await repository.changeStatus(principal, created.id, {
            status: "IN_REVIEW",
            reason: "Assigned for review",
          });
          expect(inReview.resolvedAt).toBeNull();
          const completed = await repository.changeStatus(principal, created.id, {
            status: "COMPLETED",
            reason: "Request handling completed",
          });
          expect(completed.resolvedAt).toBeInstanceOf(Date);
          await expect(
            repository.changeStatus(principal, created.id, {
              status: "REJECTED",
              reason: "Cannot reopen a completed request",
            }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });

          await tx.$executeRaw`
        UPDATE "admin_access_scopes"
        SET "scope_type" = 'CITY', "country_code" = 'IN', "state_code" = 'PB', "city_name" = 'Pathankot'
        WHERE "id" = ${grantId}::uuid
      `;
          await expect(repository.listAdmin(principal, { page: 1, pageSize: 20 })).rejects.toMatchObject({
            status: 403,
          });

          expect(await tx.auditLog.count({ where: { entityId: created.id } })).toBe(3);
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
