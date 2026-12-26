import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "scopes review decisions to immutable snapshots and audits transitions",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const subjectId = randomUUID();
    const sessionId = randomUUID();
    const grantId = randomUUID();
    const localId = randomUUID();
    const otherCityId = randomUUID();
    const legacyId = randomUUID();
    const ownId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${subjectId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'SELLER_VERIFICATION', 'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;
          await tx.$executeRaw`
        INSERT INTO "user_verifications"
          ("id", "user_id", "verification_type", "status", "country_code", "state_code", "city_name", "updated_at")
        VALUES
          (${localId}::uuid, ${subjectId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', 'Pathankot', statement_timestamp()),
          (${otherCityId}::uuid, ${subjectId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', 'Amritsar', statement_timestamp()),
          (${legacyId}::uuid, ${subjectId}::uuid, 'IDENTITY', 'PENDING', NULL, NULL, NULL, statement_timestamp()),
          (${ownId}::uuid, ${adminId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', 'Pathankot', statement_timestamp())
      `;
          const repository = new PrismaAdminVerificationsRepository({
            client: { $transaction: (callback) => callback(tx) },
          });

          const queue = await repository.listQueue(principal, 1, 20);
          expect(queue.map((row) => row.id)).toEqual([localId]);
          await expect(repository.startReview(principal, otherCityId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(repository.startReview(principal, legacyId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(repository.startReview(principal, ownId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(repository.reject(principal, localId, "reason")).rejects.toMatchObject({ code: "NOT_FOUND" });

          await tx.$executeRaw`SAVEPOINT snapshot_change`;
          await expect(tx.$executeRaw`
        UPDATE "user_verifications" SET "city_name" = 'Amritsar' WHERE "id" = ${localId}::uuid
      `).rejects.toThrow();
          await tx.$executeRaw`ROLLBACK TO SAVEPOINT snapshot_change`;

          expect((await repository.startReview(principal, localId)).status).toBe("UNDER_REVIEW");
          await expect(repository.startReview(principal, localId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          const rejected = await repository.reject(principal, localId, "Please resubmit");
          expect(rejected.status).toBe("REJECTED");
          expect(rejected.reviewedAt).toBeInstanceOf(Date);
          await expect(repository.reject(principal, localId, "duplicate")).rejects.toMatchObject({ code: "NOT_FOUND" });
          const stored = await tx.userVerification.findUniqueOrThrow({ where: { id: localId } });
          expect(stored.reviewedById).toBe(adminId);
          expect(stored.rejectionReason).toBe("Please resubmit");
          const audits = await tx.auditLog.findMany({
            where: { actorUserId: adminId },
          });
          expect(audits.map((entry) => entry.action).sort()).toEqual(
            [
              "ADMIN_VERIFICATION_QUEUE_VIEWED",
              "ADMIN_VERIFICATION_REJECTED",
              "ADMIN_VERIFICATION_REVIEW_STARTED",
            ].sort(),
          );
          expect(audits.find((entry) => entry.action === "ADMIN_VERIFICATION_REJECTED").metadata).toMatchObject({
            reason: "Please resubmit",
          });

          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'SELLER_VERIFICATION', 'GLOBAL', ${adminId}::uuid)
      `;
          const globalQueue = await repository.listQueue(principal, 1, 20);
          expect(globalQueue.map((row) => row.id).sort()).toEqual([legacyId, otherCityId].sort());

          const approvalId = randomUUID();
          const documentId = randomUUID();
          await tx.$executeRaw`
        UPDATE "users" SET "phone" = '+919876543210', "phone_verified_at" = statement_timestamp()
        WHERE "id" = ${subjectId}::uuid
      `;
          await tx.$executeRaw`
        INSERT INTO "user_verifications"
          ("id", "user_id", "verification_type", "status", "country_code", "state_code", "city_name",
            "submitted_at", "updated_at")
        VALUES (${approvalId}::uuid, ${subjectId}::uuid, 'IDENTITY', 'UNDER_REVIEW',
          'IN', 'PB', 'Pathankot', CURRENT_TIMESTAMP - INTERVAL '1 second', statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "verification_documents"
          ("id", "verification_id", "document_type", "storage_key", "original_filename", "mime_type", "file_size")
        VALUES (${documentId}::uuid, ${approvalId}::uuid, 'PAN', ${randomUUID()},
          'document.pdf', 'application/pdf', 16)
      `;
          await expect(repository.approve(principal, approvalId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.auditLog.create({
            data: {
              actorUserId: adminId,
              action: "ADMIN_VERIFICATION_DOCUMENT_ACCESS_REQUESTED",
              entityType: "VERIFICATION_DOCUMENT",
              entityId: documentId,
              metadata: { verificationId: approvalId },
            },
          });
          const approved = await repository.approve(principal, approvalId);
          expect(approved.status).toBe("VERIFIED");
          const approvedRecord = await tx.userVerification.findUniqueOrThrow({ where: { id: approvalId } });
          expect(approvedRecord.reviewedById).toBe(adminId);
          expect(approvedRecord.expiresAt).toBeNull();
          await expect(repository.approve(principal, approvalId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(
            await tx.auditLog.count({
              where: { actorUserId: adminId, entityId: approvalId, action: "ADMIN_VERIFICATION_APPROVED" },
            }),
          ).toBe(1);

          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "user_id" = ${adminId}::uuid AND "permission" = 'SELLER_VERIFICATION'
      `;
          await expect(repository.startReview(principal, otherCityId)).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(await repository.listQueue(principal, 1, 20)).toEqual([]);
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
