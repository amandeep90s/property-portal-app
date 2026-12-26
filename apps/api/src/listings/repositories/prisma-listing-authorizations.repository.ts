import { randomUUID } from "node:crypto";

import { Injectable, Logger } from "@nestjs/common";

import type { ListingAuthorityDocumentType } from "@repo/contracts";
import { type ListingAuthorityType, Prisma, type VerificationDocumentType } from "@repo/db";
import { adminPermissionPredicate } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface ListingAuthorizationDocumentInput {
  id: string;
  key: string;
  authorityType: ListingAuthorityType;
  documentType: ListingAuthorityDocumentType;
  mimeType: string;
  fileSize: number;
  filename: string;
}

interface ListingAuthorizationRecord {
  id: string;
  listingId: string;
  authorityType: ListingAuthorityType;
  status: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "REVOKED" | "EXPIRED";
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AdminListingAuthorityQueueRow {
  id: string;
  listingId: string;
  listingSlug: string;
  listingTitle: string;
  authorityType: ListingAuthorityType;
  status: "PENDING" | "UNDER_REVIEW";
  countryCode: string;
  stateCode: string;
  cityName: string;
  submittedAt: Date;
}

interface ListingAuthorityDecisionRow {
  id: string;
  status: "UNDER_REVIEW" | "APPROVED" | "REJECTED";
  reviewedAt: Date | null;
}

const authorityDocumentTypes: Record<ListingAuthorityType, readonly VerificationDocumentType[]> = {
  OWNER: ["PROPERTY_TAX_RECORD", "UTILITY_BILL", "SALE_DEED_EXCERPT", "ALLOTMENT_LETTER"],
  AUTHORIZED_REPRESENTATIVE: ["OWNER_AUTHORIZATION"],
  AUTHORIZED_DEALER: ["OWNER_AUTHORIZATION"],
};

@Injectable()
export class PrismaListingAuthorizationsRepository {
  private readonly logger = new Logger(PrismaListingAuthorizationsRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async createWithDocument(
    userId: string,
    listingId: string,
    document: ListingAuthorizationDocumentInput,
    save: () => Promise<void>,
    cleanup: () => Promise<void>,
  ): Promise<ListingAuthorizationRecord> {
    let callbackCompleted = false;
    try {
      return await this.prisma.client.$transaction(
        async (transaction) => {
          const users = await transaction.$queryRaw<{ id: string; phoneVerifiedAt: Date | null }[]>`
            SELECT "id", "phone_verified_at" AS "phoneVerifiedAt" FROM "users"
            WHERE "id" = ${userId}::uuid AND "status" = 'ACTIVE'
              AND "email_verified_at" IS NOT NULL
            FOR UPDATE
          `;
          if (!users[0]) {
            throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
          }
          if (!users[0].phoneVerifiedAt) {
            throw new ApplicationError("CONFLICT", "Verify your phone number before submitting listing authority");
          }
          const roles = await transaction.$queryRaw<{ role: string }[]>`
            SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
          `;
          if (
            roles.some((role) => role.role === "ADMIN") ||
            !roles.some((role) => role.role === "OWNER" || role.role === "DEALER")
          ) {
            throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
          }
          const identity = await transaction.$queryRaw<{ verified: boolean }[]>`
            SELECT EXISTS (
              SELECT 1 FROM "user_verifications"
              WHERE "user_id" = ${userId}::uuid AND "verification_type" = 'IDENTITY'
                AND "status" = 'VERIFIED'
                AND ("expires_at" IS NULL OR "expires_at" > statement_timestamp())
            ) AS "verified"
          `;
          if (!identity[0]?.verified) {
            throw new ApplicationError("CONFLICT", "Verified identity is required before submitting listing authority");
          }
          const listings = await transaction.$queryRaw<{ id: string }[]>`
            SELECT "id" FROM "listings"
            WHERE "id" = ${listingId}::uuid AND "seller_user_id" = ${userId}::uuid
              AND "status" = 'DRAFT' AND "deleted_at" IS NULL
            FOR UPDATE
          `;
          if (!listings[0]) throw new ApplicationError("NOT_FOUND", "Listing draft not found");
          if (!authorityDocumentTypes[document.authorityType].includes(document.documentType)) {
            throw new ApplicationError("CONFLICT", "The evidence type does not match the authority type");
          }

          const previous = await transaction.listingAuthorization.findFirst({
            where: { listingId, status: { in: ["PENDING", "UNDER_REVIEW", "APPROVED"] } },
            select: { id: true },
          });
          if (previous) {
            throw new ApplicationError("CONFLICT", "A listing-authority submission is already active");
          }

          const authorizationId = randomUUID();
          try {
            await save();
            const authorization = await transaction.listingAuthorization.create({
              data: {
                id: authorizationId,
                listingId,
                submitterUserId: userId,
                authorityType: document.authorityType,
                status: "PENDING",
              },
              select: {
                id: true,
                listingId: true,
                authorityType: true,
                status: true,
                rejectionReason: true,
                createdAt: true,
                updatedAt: true,
              },
            });
            await transaction.verificationDocument.create({
              data: {
                id: document.id,
                listingAuthorizationId: authorizationId,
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
                action: "LISTING_AUTHORITY_SUBMITTED",
                entityType: "LISTING_AUTHORIZATION",
                entityId: authorizationId,
                metadata: {
                  listingId,
                  authorityType: document.authorityType,
                  documentType: document.documentType,
                },
              },
            });
            callbackCompleted = true;
            return authorization;
          } catch (error: unknown) {
            this.logger.warn(`Listing authority upload failed; reconcile storage key ${document.key}`);
            try {
              await cleanup();
            } catch {
              this.logger.error(`Listing authority upload cleanup failed for storage key ${document.key}`);
              throw new ApplicationError("SERVICE_UNAVAILABLE", "Document upload cleanup requires operator attention");
            }
            throw error;
          }
        },
        { timeout: 30_000 },
      );
    } catch (error: unknown) {
      if (callbackCompleted) {
        this.logger.error(`Listing authority commit outcome requires reconciliation for storage key ${document.key}`);
      }
      throw error;
    }
  }

  async listMine(userId: string, listingId: string): Promise<ListingAuthorizationRecord[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const listing = await transaction.listing.findFirst({
        where: { id: listingId, sellerUserId: userId, deletedAt: null },
        select: { id: true },
      });
      if (!listing) throw new ApplicationError("NOT_FOUND", "Listing not found");
      return transaction.listingAuthorization.findMany({
        where: { listingId, submitterUserId: userId },
        select: {
          id: true,
          listingId: true,
          authorityType: true,
          status: true,
          rejectionReason: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
    });
  }

  async listDocumentsForReview(principal: { userId: string; adminSessionId: string }, authorizationId: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          id: string | null;
          documentType: ListingAuthorityDocumentType | null;
          mimeType: string | null;
          fileSize: bigint | null;
          uploadedAt: Date | null;
        }[]
      >(Prisma.sql`
        SELECT document."id", document."document_type" AS "documentType",
          document."mime_type" AS "mimeType", document."file_size" AS "fileSize",
          document."uploaded_at" AS "uploadedAt"
        FROM "listing_authorizations" AS listing_authorization
        JOIN "listings" AS listing ON listing."id" = listing_authorization."listing_id"
        LEFT JOIN "verification_documents" AS document
          ON document."listing_authorization_id" = listing_authorization."id"
          AND document."superseded_at" IS NULL
          AND document."document_type" IN (
            'PROPERTY_TAX_RECORD', 'UTILITY_BILL', 'SALE_DEED_EXCERPT',
            'ALLOTMENT_LETTER', 'OWNER_AUTHORIZATION'
          )
        WHERE listing_authorization."id" = ${authorizationId}::uuid
          AND listing_authorization."status" IN ('PENDING', 'UNDER_REVIEW')
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
            countryCode: Prisma.sql`listing."country_code"`,
            stateCode: Prisma.sql`listing."state_code"`,
            cityName: Prisma.sql`listing."city_name"`,
          })}
        ORDER BY document."uploaded_at" ASC
      `);
      if (!rows[0]) {
        throw new ApplicationError("NOT_FOUND", "Listing authority not found or unavailable for review");
      }
      const documents = rows.flatMap((row) => {
        if (row.id === null) return [];
        if (!row.documentType || !row.mimeType || row.fileSize === null || !row.uploadedAt) {
          throw new Error("Stored listing-authority document metadata is incomplete");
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
          action: "ADMIN_LISTING_AUTHORITY_DOCUMENTS_LISTED",
          entityType: "LISTING_AUTHORIZATION",
          entityId: authorizationId,
          metadata: { documentIds: documents.map((document) => document.id) },
        },
      });
      return documents;
    });
  }

  async listQueue(
    principal: { userId: string; adminSessionId: string },
    page: number,
    pageSize: number,
    status: "PENDING" | "UNDER_REVIEW" | undefined,
  ): Promise<AdminListingAuthorityQueueRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminListingAuthorityQueueRow[]>(Prisma.sql`
        SELECT listing_authorization."id", listing."id" AS "listingId", listing."slug" AS "listingSlug",
          listing."title" AS "listingTitle", listing_authorization."authority_type" AS "authorityType",
          listing_authorization."status", listing."country_code" AS "countryCode",
          listing."state_code" AS "stateCode", listing."city_name" AS "cityName",
          listing_authorization."created_at" AS "submittedAt"
        FROM "listing_authorizations" AS listing_authorization
        JOIN "listings" AS listing ON listing."id" = listing_authorization."listing_id"
        WHERE listing."deleted_at" IS NULL
          AND listing_authorization."status" IN ('PENDING', 'UNDER_REVIEW')
          AND (${status ?? null}::listing_authorization_status IS NULL
            OR listing_authorization."status" = ${status ?? null}::listing_authorization_status)
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
            countryCode: Prisma.sql`listing."country_code"`,
            stateCode: Prisma.sql`listing."state_code"`,
            cityName: Prisma.sql`listing."city_name"`,
          })}
        ORDER BY listing_authorization."created_at" ASC, listing_authorization."id" ASC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_AUTHORITY_QUEUE_VIEWED",
          entityType: "LISTING_AUTHORIZATION",
          metadata: {
            page,
            pageSize,
            status: status ?? null,
            authorizationIds: rows.map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async startReview(
    principal: { userId: string; adminSessionId: string },
    id: string,
  ): Promise<ListingAuthorityDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingAuthorityDecisionRow[]>(Prisma.sql`
        UPDATE "listing_authorizations" AS listing_authorization
        SET "status" = 'UNDER_REVIEW', "updated_at" = statement_timestamp()
        WHERE listing_authorization."id" = ${id}::uuid AND listing_authorization."status" = 'PENDING'
          AND EXISTS (
            SELECT 1 FROM "listings" AS listing
            WHERE listing."id" = listing_authorization."listing_id" AND listing."deleted_at" IS NULL
              AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
                countryCode: Prisma.sql`listing."country_code"`,
                stateCode: Prisma.sql`listing."state_code"`,
                cityName: Prisma.sql`listing."city_name"`,
              })}
          )
        RETURNING listing_authorization."id", listing_authorization."status", listing_authorization."updated_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing authority not found or unavailable for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_AUTHORITY_REVIEW_STARTED",
          entityType: "LISTING_AUTHORIZATION",
          entityId: id,
          metadata: { from: "PENDING", to: "UNDER_REVIEW" },
        },
      });
      return row;
    });
  }

  async approve(
    principal: { userId: string; adminSessionId: string },
    id: string,
  ): Promise<ListingAuthorityDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingAuthorityDecisionRow[]>(Prisma.sql`
        UPDATE "listing_authorizations" AS listing_authorization
        SET "status" = 'APPROVED', "reviewed_by" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp(), "updated_at" = statement_timestamp()
        WHERE listing_authorization."id" = ${id}::uuid AND listing_authorization."status" = 'UNDER_REVIEW'
          AND EXISTS (
            SELECT 1 FROM "listings" AS listing
            WHERE listing."id" = listing_authorization."listing_id" AND listing."deleted_at" IS NULL
              AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
                countryCode: Prisma.sql`listing."country_code"`,
                stateCode: Prisma.sql`listing."state_code"`,
                cityName: Prisma.sql`listing."city_name"`,
              })}
          )
          AND EXISTS (
            SELECT 1 FROM "verification_documents" AS document
            WHERE document."listing_authorization_id" = listing_authorization."id"
              AND document."superseded_at" IS NULL
              AND (
                (listing_authorization."authority_type" = 'OWNER' AND document."document_type" IN (
                  'PROPERTY_TAX_RECORD', 'UTILITY_BILL', 'SALE_DEED_EXCERPT', 'ALLOTMENT_LETTER'
                ))
                OR (listing_authorization."authority_type" IN ('AUTHORIZED_REPRESENTATIVE', 'AUTHORIZED_DEALER')
                  AND document."document_type" = 'OWNER_AUTHORIZATION')
              )
          )
        RETURNING listing_authorization."id", listing_authorization."status", listing_authorization."reviewed_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing authority not found or approval requirements are unmet");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_AUTHORITY_APPROVED",
          entityType: "LISTING_AUTHORIZATION",
          entityId: id,
          metadata: { from: "UNDER_REVIEW", to: "APPROVED" },
        },
      });
      return row;
    });
  }

  async getApprovalEvidence(
    principal: { userId: string; adminSessionId: string },
    id: string,
  ): Promise<{ storageKey: string; fileSize: bigint }> {
    const rows = await this.prisma.client.$queryRaw<{ storageKey: string; fileSize: bigint }[]>(Prisma.sql`
      SELECT document."storage_key" AS "storageKey", document."file_size" AS "fileSize"
      FROM "listing_authorizations" AS listing_authorization
      JOIN "listings" AS listing ON listing."id" = listing_authorization."listing_id"
      JOIN "verification_documents" AS document
        ON document."listing_authorization_id" = listing_authorization."id"
        AND document."superseded_at" IS NULL
      WHERE listing_authorization."id" = ${id}::uuid AND listing_authorization."status" = 'UNDER_REVIEW'
        AND (
          (listing_authorization."authority_type" = 'OWNER' AND document."document_type" IN (
            'PROPERTY_TAX_RECORD', 'UTILITY_BILL', 'SALE_DEED_EXCERPT', 'ALLOTMENT_LETTER'
          ))
          OR (listing_authorization."authority_type" IN ('AUTHORIZED_REPRESENTATIVE', 'AUTHORIZED_DEALER')
            AND document."document_type" = 'OWNER_AUTHORIZATION')
        )
        AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
          countryCode: Prisma.sql`listing."country_code"`,
          stateCode: Prisma.sql`listing."state_code"`,
          cityName: Prisma.sql`listing."city_name"`,
        })}
      ORDER BY document."uploaded_at" DESC LIMIT 1
    `);
    if (!rows[0]) {
      throw new ApplicationError("NOT_FOUND", "Listing authority evidence is unavailable for approval");
    }
    return rows[0];
  }

  async reject(
    principal: { userId: string; adminSessionId: string },
    id: string,
    reason: string,
  ): Promise<ListingAuthorityDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingAuthorityDecisionRow[]>(Prisma.sql`
        UPDATE "listing_authorizations" AS listing_authorization
        SET "status" = 'REJECTED', "reviewed_by" = ${principal.userId}::uuid,
          "reviewed_at" = statement_timestamp(), "rejection_reason" = ${reason},
          "updated_at" = statement_timestamp()
        WHERE listing_authorization."id" = ${id}::uuid AND listing_authorization."status" = 'UNDER_REVIEW'
          AND EXISTS (
            SELECT 1 FROM "listings" AS listing
            WHERE listing."id" = listing_authorization."listing_id" AND listing."deleted_at" IS NULL
              AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
                countryCode: Prisma.sql`listing."country_code"`,
                stateCode: Prisma.sql`listing."state_code"`,
                cityName: Prisma.sql`listing."city_name"`,
              })}
          )
        RETURNING listing_authorization."id", listing_authorization."status", listing_authorization."reviewed_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing authority not found or unavailable for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_AUTHORITY_REJECTED",
          entityType: "LISTING_AUTHORIZATION",
          entityId: id,
          metadata: { from: "UNDER_REVIEW", to: "REJECTED", reason },
        },
      });
      return row;
    });
  }

  async findDocumentForReview(
    principal: { userId: string; adminSessionId: string },
    authorizationId: string,
    documentId: string,
  ): Promise<string> {
    return this.authorizeDocumentReview(principal, authorizationId, documentId);
  }

  async authorizeDocumentReview(
    principal: { userId: string; adminSessionId: string },
    authorizationId: string,
    documentId: string,
  ): Promise<string> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<{ storageKey: string }[]>(Prisma.sql`
        SELECT document."storage_key" AS "storageKey"
        FROM "verification_documents" AS document
        JOIN "listing_authorizations" AS listing_authorization
          ON listing_authorization."id" = document."listing_authorization_id"
        JOIN "listings" AS listing ON listing."id" = listing_authorization."listing_id"
        WHERE listing_authorization."id" = ${authorizationId}::uuid
          AND document."id" = ${documentId}::uuid AND document."superseded_at" IS NULL
          AND document."document_type" IN (
            'PROPERTY_TAX_RECORD', 'UTILITY_BILL', 'SALE_DEED_EXCERPT',
            'ALLOTMENT_LETTER', 'OWNER_AUTHORIZATION'
          )
          AND listing_authorization."status" IN ('PENDING', 'UNDER_REVIEW')
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", {
            countryCode: Prisma.sql`listing."country_code"`,
            stateCode: Prisma.sql`listing."state_code"`,
            cityName: Prisma.sql`listing."city_name"`,
          })}
      `);
      if (!rows[0]) {
        throw new ApplicationError("NOT_FOUND", "Document not found or unavailable for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_AUTHORITY_DOCUMENT_ACCESS_REQUESTED",
          entityType: "VERIFICATION_DOCUMENT",
          entityId: documentId,
          metadata: { authorizationId },
        },
      });
      return rows[0].storageKey;
    });
  }
}
