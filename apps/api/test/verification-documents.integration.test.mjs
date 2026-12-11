import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { createPrismaClient } from "@repo/db";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";
import { PrismaVerificationDocumentsRepository } from "@/verifications/repositories/prisma-verification-documents.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "replaces draft evidence and submits it for scoped audited review",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const ownerId = randomUUID();
    const otherId = randomUUID();
    const adminId = randomUUID();
    const sessionId = randomUUID();
    const documentId = randomUUID();
    const replacementId = randomUUID();
    const grantId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");
    const document = {
      id: documentId,
      key: `verification-documents/${randomUUID()}`,
      documentType: "PAN",
      mimeType: "application/pdf",
      fileSize: 16,
      filename: "document.pdf",
    };
    const checkDocument = async () => {};

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${ownerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')`;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'SELLER_VERIFICATION', 'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;
          const repository = new PrismaVerificationDocumentsRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          const draft = await repository.createDraft(ownerId, "IDENTITY");
          await expect(repository.createDraft(ownerId, "IDENTITY")).rejects.toMatchObject({ code: "CONFLICT" });
          const otherTypeDraft = await repository.createDraft(ownerId, "DEALER_BUSINESS");
          expect(otherTypeDraft.verificationType).toBe("DEALER_BUSINESS");
          const existingAttemptId = randomUUID();
          await tx.$executeRaw`
        INSERT INTO "user_verifications" ("id", "user_id", "verification_type", "status", "updated_at")
        VALUES (${existingAttemptId}::uuid, ${ownerId}::uuid, 'IDENTITY', 'PENDING', statement_timestamp())
      `;
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({
            code: "CONFLICT",
            message: "A verification is already in progress for this type",
          });
          await tx.$executeRaw`
        UPDATE "user_verifications" SET "status" = 'REJECTED' WHERE "id" = ${existingAttemptId}::uuid
      `;
          await expect(repository.submit(otherId, draft.id, checkDocument)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({ code: "CONFLICT" });
          const phone = `+919${(BigInt(`0x${ownerId.replaceAll("-", "")}`) % 10000000000n).toString().padStart(10, "0")}`;
          await tx.$executeRaw`
        UPDATE "users" SET "phone" = ${phone}, "phone_verified_at" = statement_timestamp()
        WHERE "id" = ${ownerId}::uuid
      `;
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({ code: "CONFLICT" });
          await tx.$executeRaw`
        INSERT INTO "user_profiles" ("user_id", "username", "full_name", "country_code",
          "country_name", "state_code", "state_name", "city_name", "updated_at")
        VALUES (${ownerId}::uuid, ${ownerId}, 'Synthetic User', 'IN', 'India', 'PB', 'Punjab',
          'Invalid Test City', statement_timestamp())
      `;
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({ code: "CONFLICT" });
          await tx.$executeRaw`
        UPDATE "user_profiles" SET "city_name" = 'Pathankot' WHERE "user_id" = ${ownerId}::uuid
      `;
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({ code: "CONFLICT" });
          let saves = 0;
          let cleanups = 0;
          const save = async () => {
            saves++;
          };
          const cleanup = async () => {
            cleanups++;
          };
          await expect(
            repository.addDocument(otherId, draft.id, document, save, cleanup),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.addDocument(
              ownerId,
              draft.id,
              { ...document, documentType: "BUSINESS_REGISTRATION" },
              save,
              cleanup,
            ),
          ).rejects.toMatchObject({ code: "CONFLICT" });
          expect(saves).toBe(0);
          await expect(
            repository.addDocument(
              ownerId,
              draft.id,
              document,
              async () => {
                throw new Error("simulated storage failure");
              },
              cleanup,
            ),
          ).rejects.toThrow("simulated storage failure");
          expect(cleanups).toBe(1);
          await repository.addDocument(ownerId, draft.id, document, save, cleanup);
          const replacement = {
            ...document,
            id: replacementId,
            key: `verification-documents/${randomUUID()}`,
          };
          await expect(
            repository.addDocument(
              ownerId,
              draft.id,
              replacement,
              async () => {
                throw new Error("replacement failed");
              },
              cleanup,
            ),
          ).rejects.toThrow("replacement failed");
          expect(
            (await tx.verificationDocument.findUniqueOrThrow({ where: { id: documentId } }))
              .supersededAt,
          ).toBeNull();
          await repository.addDocument(ownerId, draft.id, replacement, save, cleanup);
          expect(saves).toBe(2);
          expect(
            (await tx.verificationDocument.findUniqueOrThrow({ where: { id: documentId } }))
              .supersededAt,
          ).toBeInstanceOf(Date);
          expect(
            (await tx.verificationDocument.findUniqueOrThrow({ where: { id: replacementId } }))
              .supersededAt,
          ).toBeNull();
          await expect(repository.listForReview(principal, draft.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.submit(ownerId, draft.id, async () => {
              throw new Error("storage unavailable");
            }),
          ).rejects.toThrow("storage unavailable");
          expect(
            (await tx.userVerification.findUniqueOrThrow({ where: { id: draft.id } })).status,
          ).toBe("NOT_SUBMITTED");
          const submitted = await repository.submit(ownerId, draft.id, async (key, fileSize) => {
            expect(key).toBe(replacement.key);
            expect(fileSize).toBe(replacement.fileSize);
          });
          expect(submitted.submittedAt).toBeInstanceOf(Date);
          const stored = await tx.userVerification.findUniqueOrThrow({ where: { id: draft.id } });
          expect(stored).toMatchObject({
            status: "PENDING",
            countryCode: "IN",
            stateCode: "PB",
            cityName: "Pathankot",
            submittedAt: submitted.submittedAt,
          });
          await expect(repository.createDraft(ownerId, "IDENTITY")).rejects.toMatchObject({ code: "CONFLICT" });
          await tx.$executeRaw`UPDATE "user_profiles" SET "city_name" = 'Amritsar' WHERE "user_id" = ${ownerId}::uuid`;
          expect(
            (await tx.userVerification.findUniqueOrThrow({ where: { id: draft.id } })).cityName,
          ).toBe("Pathankot");
          await expect(repository.submit(ownerId, draft.id, checkDocument)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.addDocument(
              ownerId,
              draft.id,
              { ...replacement, id: randomUUID() },
              save,
              cleanup,
            ),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          const queueRepository = new PrismaAdminVerificationsRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          expect(
            (await queueRepository.listQueue(principal, 1, 20)).map((item) => item.id),
          ).toContain(draft.id);
          expect(
            (await repository.listForReview(principal, draft.id)).map((item) => item.id),
          ).toEqual([replacementId]);
          expect(await repository.authorizeReview(principal, draft.id, replacementId)).toBe(
            replacement.key,
          );
          await expect(
            repository.authorizeReview(principal, draft.id, documentId),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.authorizeReview(principal, draft.id, randomUUID()),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.$executeRaw`UPDATE "admin_access_scopes" SET "city_name" = 'Amritsar' WHERE "id" = ${grantId}::uuid`;
          await expect(repository.listForReview(principal, draft.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.authorizeReview(principal, draft.id, replacementId),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.$executeRaw`UPDATE "admin_access_scopes" SET "city_name" = 'Pathankot' WHERE "id" = ${grantId}::uuid`;
          const selfVerificationId = randomUUID();
          await tx.$executeRaw`
        INSERT INTO "user_verifications" ("id", "user_id", "verification_type", "status",
          "country_code", "state_code", "city_name", "updated_at")
        VALUES (${selfVerificationId}::uuid, ${adminId}::uuid, 'IDENTITY', 'PENDING',
          'IN', 'PB', 'Pathankot', statement_timestamp())
      `;
          await expect(
            repository.listForReview(principal, selfVerificationId),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          const audits = await tx.auditLog.findMany({
            where: { entityId: { in: [documentId, replacementId, draft.id] } },
          });
          expect(audits.map((entry) => entry.action)).toEqual(
            expect.arrayContaining([
              "VERIFICATION_DOCUMENT_UPLOADED",
              "VERIFICATION_DOCUMENT_REPLACED",
              "VERIFICATION_SUBMITTED",
              "ADMIN_VERIFICATION_DOCUMENTS_LISTED",
              "ADMIN_VERIFICATION_DOCUMENT_ACCESS_REQUESTED",
            ]),
          );
          expect(
            audits.find((entry) => entry.action === "VERIFICATION_DOCUMENT_REPLACED").metadata,
          ).toEqual({ verificationId: draft.id, supersededDocumentIds: [documentId] });
          await tx.$executeRaw`UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second' WHERE "id" = ${grantId}::uuid`;
          await expect(repository.listForReview(principal, draft.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.authorizeReview(principal, draft.id, replacementId),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.$executeRaw`
        UPDATE "user_verifications" SET "status" = 'UNDER_REVIEW' WHERE "id" = ${draft.id}::uuid
      `;
          await expect(repository.createDraft(ownerId, "IDENTITY")).rejects.toMatchObject({ code: "CONFLICT" });
          await tx.$executeRaw`
        UPDATE "user_verifications" SET "status" = 'REJECTED' WHERE "id" = ${draft.id}::uuid
      `;
          const retry = await repository.createDraft(ownerId, "IDENTITY");
          expect(retry.id).not.toBe(draft.id);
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
