import { Injectable, Logger } from "@nestjs/common";

import { Prisma, type VerificationDocumentType, type VerificationType } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { resolveCatalogLocation } from "@/common/catalog-location.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const verificationCity = {
  countryCode: Prisma.sql`verification."country_code"`,
  stateCode: Prisma.sql`verification."state_code"`,
  cityName: Prisma.sql`verification."city_name"`,
};
const allowedDocumentTypes: Record<VerificationType, readonly VerificationDocumentType[]> = {
  IDENTITY: ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"],
  DEALER_BUSINESS: ["BUSINESS_REGISTRATION"],
  RERA_AGENT_REGISTRATION: ["RERA_CERTIFICATE"],
};
const matchingDocumentTypes = Prisma.sql`(
  (verification."verification_type" = 'IDENTITY'
    AND document."document_type" IN ('PAN', 'VOTER_ID', 'DRIVING_LICENCE', 'PASSPORT'))
  OR (verification."verification_type" = 'DEALER_BUSINESS'
    AND document."document_type" = 'BUSINESS_REGISTRATION')
  OR (verification."verification_type" = 'RERA_AGENT_REGISTRATION'
    AND document."document_type" = 'RERA_CERTIFICATE')
)`;

interface DocumentRow {
  id: string;
  documentType: VerificationDocumentType;
  mimeType: string;
  fileSize: bigint;
  uploadedAt: Date;
}

@Injectable()
export class PrismaVerificationDocumentsRepository {
  private readonly logger = new Logger(PrismaVerificationDocumentsRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async createDraft(userId: string, verificationType: VerificationType) {
    return this.prisma.client.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "users"
        WHERE "id" = ${userId}::uuid AND "status" = 'ACTIVE' AND "email_verified_at" IS NOT NULL
        FOR UPDATE
      `;
      if (!users[0]) {
        throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      }
      const existing = await transaction.userVerification.findFirst({
        where: {
          userId,
          verificationType,
          status: { in: ["NOT_SUBMITTED", "PENDING", "UNDER_REVIEW"] },
        },
        select: { id: true },
      });
      if (existing) {
        throw new ApplicationError("CONFLICT", "A verification is already in progress for this type");
      }
      return transaction.userVerification.create({
        data: { userId, verificationType, status: "NOT_SUBMITTED" },
        select: { id: true, verificationType: true, status: true },
      });
    });
  }

  async addDocument(
    userId: string,
    verificationId: string,
    document: {
      id: string;
      key: string;
      documentType: VerificationDocumentType;
      mimeType: string;
      fileSize: number;
      filename: string;
    },
    save: () => Promise<void>,
    cleanup: () => Promise<void>,
  ): Promise<void> {
    let callbackCompleted = false;
    try {
      await this.prisma.client.$transaction(
        async (transaction) => {
          const rows = await transaction.$queryRaw<{ verificationType: VerificationType }[]>`
          SELECT verification."verification_type" AS "verificationType"
          FROM "user_verifications" AS verification
          JOIN "users" AS subject ON subject."id" = verification."user_id"
          WHERE verification."id" = ${verificationId}::uuid
            AND verification."user_id" = ${userId}::uuid
            AND verification."status" = 'NOT_SUBMITTED'
            AND subject."status" = 'ACTIVE' AND subject."email_verified_at" IS NOT NULL
          FOR UPDATE OF verification
        `;
          const verification = rows[0];
          if (!verification) {
            throw new ApplicationError("NOT_FOUND", "Verification draft not found");
          }
          if (!allowedDocumentTypes[verification.verificationType].includes(document.documentType)) {
            throw new ApplicationError("CONFLICT", "Document type does not match the verification type");
          }
          const existing = await transaction.verificationDocument.findMany({
            where: { verificationId, supersededAt: null },
            select: { id: true },
          });
          try {
            await save();
            await transaction.$executeRaw`
            UPDATE "verification_documents"
            SET "superseded_at" = statement_timestamp()
            WHERE "verification_id" = ${verificationId}::uuid AND "superseded_at" IS NULL
          `;
            await transaction.verificationDocument.create({
              data: {
                id: document.id,
                verificationId,
                documentType: document.documentType,
                storageKey: document.key,
                originalFilename: document.filename,
                mimeType: document.mimeType,
                fileSize: BigInt(document.fileSize),
              },
            });
            await transaction.auditLog.create({
              data: {
                actorUserId: userId,
                action: existing.length ? "VERIFICATION_DOCUMENT_REPLACED" : "VERIFICATION_DOCUMENT_UPLOADED",
                entityType: "VERIFICATION_DOCUMENT",
                entityId: document.id,
                metadata: {
                  verificationId,
                  supersededDocumentIds: existing.map((item) => item.id),
                },
              },
            });
          } catch (error: unknown) {
            this.logger.warn(`Document upload failed; reconcile storage key ${document.key}`);
            try {
              await cleanup();
            } catch {
              this.logger.error(`Document upload cleanup failed for storage key ${document.key}`);
              throw new ApplicationError("SERVICE_UNAVAILABLE", "Document upload cleanup requires operator attention");
            }
            throw error;
          }
          callbackCompleted = true;
        },
        { timeout: 30_000 },
      );
    } catch (error: unknown) {
      if (callbackCompleted) {
        this.logger.error(`Document upload commit outcome requires reconciliation for storage key ${document.key}`);
      }
      throw error;
    }
  }

  async submit(
    userId: string,
    verificationId: string,
    checkDocument: (key: string, fileSize: number) => Promise<void>,
  ): Promise<{ id: string; submittedAt: Date }> {
    return this.prisma.client.$transaction(
      async (transaction) => {
        const users = await transaction.$queryRaw<
          {
            status: string;
            emailVerifiedAt: Date | null;
            phone: string | null;
            phoneVerifiedAt: Date | null;
          }[]
        >`
        SELECT "status", "email_verified_at" AS "emailVerifiedAt", "phone",
          "phone_verified_at" AS "phoneVerifiedAt"
        FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
        const user = users[0];
        if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
          throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
        }

        const verifications = await transaction.$queryRaw<
          {
            verificationType: VerificationType;
            countryCode: string | null;
            stateCode: string | null;
            cityName: string | null;
          }[]
        >`
        SELECT "verification_type" AS "verificationType", "country_code" AS "countryCode",
          "state_code" AS "stateCode", "city_name" AS "cityName"
        FROM "user_verifications"
        WHERE "id" = ${verificationId}::uuid AND "user_id" = ${userId}::uuid
          AND "status" = 'NOT_SUBMITTED'
        FOR UPDATE
      `;
        const verification = verifications[0];
        if (!verification) {
          throw new ApplicationError("NOT_FOUND", "Verification draft not found");
        }
        if (verification.countryCode || verification.stateCode || verification.cityName) {
          throw new ApplicationError("CONFLICT", "This draft already has a submission location");
        }
        const inProgress = await transaction.userVerification.findFirst({
          where: {
            userId,
            verificationType: verification.verificationType,
            id: { not: verificationId },
            status: { in: ["PENDING", "UNDER_REVIEW"] },
          },
          select: { id: true },
        });
        if (inProgress) {
          throw new ApplicationError("CONFLICT", "A verification is already in progress for this type");
        }
        if (!user.phone || !user.phoneVerifiedAt) {
          throw new ApplicationError("CONFLICT", "Verify your phone number before submitting");
        }

        const profiles = await transaction.$queryRaw<{ countryCode: string; stateCode: string; cityName: string }[]>`
        SELECT "country_code" AS "countryCode", "state_code" AS "stateCode", "city_name" AS "cityName"
        FROM "user_profiles" WHERE "user_id" = ${userId}::uuid FOR SHARE
      `;
        const profile = profiles[0];
        if (!profile) {
          throw new ApplicationError("CONFLICT", "Create a profile with a valid location before submitting");
        }
        const location = resolveCatalogLocation(profile.countryCode, profile.stateCode, profile.cityName);
        if (!location) {
          throw new ApplicationError("CONFLICT", "Select a valid profile country, state and city before submitting");
        }

        const documents = await transaction.verificationDocument.findMany({
          where: { verificationId, supersededAt: null },
          select: {
            documentType: true,
            listingAuthorizationId: true,
            storageKey: true,
            fileSize: true,
          },
        });
        if (
          documents.length !== 1 ||
          !documents[0] ||
          documents[0].listingAuthorizationId !== null ||
          !allowedDocumentTypes[verification.verificationType].includes(documents[0].documentType)
        ) {
          throw new ApplicationError("CONFLICT", "Add one matching document before submitting");
        }
        const fileSize = Number(documents[0].fileSize);
        if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
          throw new Error("Stored verification document size is invalid");
        }
        await checkDocument(documents[0].storageKey, fileSize);
        const clocks = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
        const submittedAt = clocks[0]?.now;
        if (!submittedAt) {
          throw new Error("Could not read database time");
        }
        await transaction.userVerification.update({
          where: { id: verificationId },
          data: {
            status: "PENDING",
            submittedAt,
            countryCode: location.countryCode,
            stateCode: location.stateCode,
            cityName: location.cityName,
          },
        });
        await transaction.auditLog.create({
          data: {
            actorUserId: userId,
            action: "VERIFICATION_SUBMITTED",
            entityType: "USER_VERIFICATION",
            entityId: verificationId,
            metadata: { verificationType: verification.verificationType },
          },
        });
        return { id: verificationId, submittedAt };
      },
      { timeout: 30_000 },
    );
  }

  async listForReview(principal: AdminPrincipal, verificationId: string): Promise<DocumentRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          id: string | null;
          documentType: VerificationDocumentType | null;
          mimeType: string | null;
          fileSize: bigint | null;
          uploadedAt: Date | null;
        }[]
      >(Prisma.sql`
        SELECT document."id", document."document_type" AS "documentType",
          document."mime_type" AS "mimeType", document."file_size" AS "fileSize",
          document."uploaded_at" AS "uploadedAt"
        FROM "user_verifications" AS verification
        LEFT JOIN "verification_documents" AS document
          ON document."verification_id" = verification."id"
          AND document."superseded_at" IS NULL
          AND ${matchingDocumentTypes}
        WHERE verification."id" = ${verificationId}::uuid
          AND verification."status" IN ('PENDING', 'UNDER_REVIEW')
          AND verification."user_id" <> ${principal.userId}::uuid
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
        ORDER BY document."uploaded_at" ASC
      `);
      if (!rows[0]) {
        throw new ApplicationError("NOT_FOUND", "Verification not found or not available for review");
      }
      const documents: DocumentRow[] = rows.flatMap((row) => {
        if (row.id === null) return [];
        if (!row.documentType || !row.mimeType || row.fileSize === null || !row.uploadedAt) {
          throw new Error("Stored verification document metadata is incomplete");
        }
        return [
          {
            id: row.id,
            documentType: row.documentType,
            mimeType: row.mimeType,
            fileSize: row.fileSize,
            uploadedAt: row.uploadedAt,
          },
        ];
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_DOCUMENTS_LISTED",
          entityType: "USER_VERIFICATION",
          entityId: verificationId,
          metadata: { documentIds: documents.map((document) => document.id) },
        },
      });
      return documents;
    });
  }

  async authorizeReview(principal: AdminPrincipal, verificationId: string, documentId: string): Promise<string> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<{ storageKey: string }[]>(Prisma.sql`
        SELECT document."storage_key" AS "storageKey"
        FROM "verification_documents" AS document
        JOIN "user_verifications" AS verification ON verification."id" = document."verification_id"
        WHERE verification."id" = ${verificationId}::uuid
          AND document."id" = ${documentId}::uuid
          AND document."superseded_at" IS NULL
          AND ${matchingDocumentTypes}
          AND verification."status" IN ('PENDING', 'UNDER_REVIEW')
          AND verification."user_id" <> ${principal.userId}::uuid
          AND ${adminPermissionPredicate(principal, "SELLER_VERIFICATION", verificationCity)}
      `);
      if (!rows[0]) {
        throw new ApplicationError("NOT_FOUND", "Document not found or not available for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_VERIFICATION_DOCUMENT_ACCESS_REQUESTED",
          entityType: "VERIFICATION_DOCUMENT",
          entityId: documentId,
          metadata: { verificationId },
        },
      });
      return rows[0].storageKey;
    });
  }
}
