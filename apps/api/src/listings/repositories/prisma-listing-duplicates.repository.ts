import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import type {
  DuplicateAppealCreate,
  DuplicateAppealDecision,
  DuplicateAppealListResponse,
  DuplicateAppealQuery,
  DuplicateAppealResponse,
  DuplicateCandidateComparisonResponse,
  DuplicateCandidateDecision,
  DuplicateCandidateDecisionResponse,
  DuplicateCandidateListResponse,
  DuplicateCandidateQuery,
  DuplicateComparisonListing,
  DuplicateListingReviewResponse,
  DuplicatePageQuery,
  DuplicateSellerAppealListResponse,
  DuplicateSellerDecisionListResponse,
  DuplicateStartReview,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type WithDate<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: T[P] extends string ? Date : Date | null;
};
type CandidateRow = WithDate<DuplicateCandidateListResponse["items"][number], "createdAt" | "reviewedAt">;
type AppealRow = WithDate<DuplicateAppealListResponse["items"][number], "createdAt" | "reviewedAt">;
type SellerAppealRow = WithDate<DuplicateSellerAppealListResponse["items"][number], "createdAt" | "reviewedAt">;
type SellerDecisionRow = WithDate<DuplicateSellerDecisionListResponse["items"][number], "reviewedAt">;
type Transaction = Prisma.TransactionClient;
type ComparisonListingRow = Omit<DuplicateComparisonListing, "authorityAttestedAt"> & {
  authorityAttestedAt: Date | null;
};

const joins = Prisma.sql`
  JOIN "listings" AS first_listing ON first_listing."id" = candidate."listing_id"
  JOIN "listings" AS second_listing ON second_listing."id" = candidate."candidate_listing_id"
`;
const firstCity = {
  countryCode: Prisma.sql`first_listing."country_code"`,
  stateCode: Prisma.sql`first_listing."state_code"`,
  cityName: Prisma.sql`first_listing."city_name"`,
};
const secondCity = {
  countryCode: Prisma.sql`second_listing."country_code"`,
  stateCode: Prisma.sql`second_listing."state_code"`,
  cityName: Prisma.sql`second_listing."city_name"`,
};
const latestCandidate = Prisma.sql`
  NOT EXISTS (
    SELECT 1 FROM "listing_duplicate_candidates" AS newer
    WHERE newer."listing_id" = candidate."listing_id"
      AND newer."candidate_listing_id" = candidate."candidate_listing_id"
      AND newer."generation" > candidate."generation"
  )
`;

function candidateAccess(principal: AdminPrincipal): Prisma.Sql {
  return Prisma.sql`
    first_listing."seller_user_id" <> ${principal.userId}::uuid
    AND second_listing."seller_user_id" <> ${principal.userId}::uuid
    AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", firstCity)}
    AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", secondCity)}
  `;
}

function sellerAccess(userId: string): Prisma.Sql {
  return Prisma.sql`
    listing."seller_user_id" = ${userId}::uuid AND listing."deleted_at" IS NULL
    AND EXISTS (
      SELECT 1 FROM "users" AS seller WHERE seller."id" = ${userId}::uuid
        AND seller."status" = 'ACTIVE' AND seller."deleted_at" IS NULL
        AND seller."email_verified_at" IS NOT NULL
        AND EXISTS (SELECT 1 FROM "user_roles" AS role WHERE role."user_id" = seller."id"
          AND role."role" IN ('OWNER', 'DEALER'))
        AND NOT EXISTS (SELECT 1 FROM "user_roles" AS role WHERE role."user_id" = seller."id"
          AND role."role" = 'ADMIN')
    )
  `;
}

async function lockCandidate(transaction: Transaction, principal: AdminPrincipal, id: string): Promise<void> {
  const rows = await transaction.$queryRaw<{ id: string; firstId: string; secondId: string }[]>(Prisma.sql`
    SELECT candidate."id", candidate."listing_id" AS "firstId", candidate."candidate_listing_id" AS "secondId"
    FROM "listing_duplicate_candidates" AS candidate ${joins}
    WHERE candidate."id" = ${id}::uuid AND ${candidateAccess(principal)}
    FOR UPDATE OF candidate
  `);
  const candidate = rows[0];
  if (!candidate) throw new ApplicationError("NOT_FOUND", "Duplicate candidate not found or unavailable");
  await transaction.$queryRaw(Prisma.sql`
    SELECT "id" FROM "listings" WHERE "id" IN (${candidate.firstId}::uuid, ${candidate.secondId}::uuid)
    ORDER BY "id" FOR UPDATE
  `);
  const authorized = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT candidate."id" FROM "listing_duplicate_candidates" AS candidate ${joins}
    WHERE candidate."id" = ${id}::uuid AND ${candidateAccess(principal)}
  `);
  if (!authorized[0]) throw new ApplicationError("NOT_FOUND", "Duplicate candidate not found or unavailable");
}

@Injectable()
export class PrismaListingDuplicatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async comparison(principal: AdminPrincipal, id: string): Promise<DuplicateCandidateComparisonResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ComparisonListingRow[]>(Prisma.sql`
        WITH authorized_candidate AS (
          SELECT candidate."listing_id" AS first_id, candidate."candidate_listing_id" AS second_id
          FROM "listing_duplicate_candidates" AS candidate ${joins}
          WHERE candidate."id" = ${id}::uuid AND ${candidateAccess(principal)}
        )
        SELECT listing."id", listing."slug", listing."title", listing."description",
          listing."purpose", listing."status", property_type."name" AS "propertyType",
          listing."country_code" AS "countryCode", listing."state_code" AS "stateCode",
          listing."city_name" AS "cityName", locality."name" AS "locality", listing."address",
          listing."price"::text AS "price", listing."price_type" AS "priceType", listing."negotiable",
          listing."area_value"::text AS "areaValue", listing."area_unit" AS "areaUnit",
          listing."area_basis" AS "areaBasis", listing."bedrooms", listing."bathrooms", listing."furnishing",
          listing."authority_attested_at" AS "authorityAttestedAt",
          (SELECT count(*)::int FROM "listing_images" AS image WHERE image."listing_id" = listing."id") AS "photoCount",
          (listing."deleted_at" IS NOT NULL) AS "isDeleted"
        FROM authorized_candidate AS pair
        JOIN "listings" AS listing ON listing."id" IN (pair.first_id, pair.second_id)
        JOIN "property_types" AS property_type ON property_type."id" = listing."property_type_id"
        LEFT JOIN "localities" AS locality ON locality."id" = listing."locality_id"
        ORDER BY CASE WHEN listing."id" = pair.first_id THEN 0 ELSE 1 END
      `);
      if (rows.length === 0) throw new ApplicationError("NOT_FOUND", "Duplicate candidate not found or unavailable");
      const [listing, candidateListing] = rows;
      if (!listing || !candidateListing || rows.length !== 2) {
        throw new Error("Duplicate candidate comparison is incomplete");
      }

      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_COMPARISON_VIEWED",
          entityType: "LISTING_DUPLICATE_CANDIDATE",
          entityId: id,
          metadata: { listingIds: [listing.id, candidateListing.id] },
        },
      });
      const toComparison = (row: ComparisonListingRow): DuplicateComparisonListing => ({
        ...row,
        authorityAttestedAt: row.authorityAttestedAt?.toISOString() ?? null,
      });
      return { candidateId: id, listing: toComparison(listing), candidateListing: toComparison(candidateListing) };
    });
  }

  async comparisonImages(principal: AdminPrincipal, id: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          firstId: string;
          secondId: string;
          listingId: string | null;
          id: string | null;
          storageKey: string | null;
          sortOrder: number | null;
          isCover: boolean | null;
          width: number | null;
          height: number | null;
        }[]
      >(Prisma.sql`
        SELECT candidate."listing_id" AS "firstId", candidate."candidate_listing_id" AS "secondId",
          image."listing_id" AS "listingId", image."id", image."storage_key" AS "storageKey",
          image."sort_order" AS "sortOrder", image."is_cover" AS "isCover",
          image."width", image."height"
        FROM "listing_duplicate_candidates" AS candidate ${joins}
        LEFT JOIN "listing_images" AS image
          ON image."listing_id" IN (candidate."listing_id", candidate."candidate_listing_id")
        WHERE candidate."id" = ${id}::uuid AND ${candidateAccess(principal)}
        ORDER BY image."sort_order" ASC
      `);
      const candidate = rows[0];
      if (!candidate) throw new ApplicationError("NOT_FOUND", "Duplicate candidate not found or unavailable");
      const images = rows.flatMap((row) => {
        if (row.id === null) return [];
        if (row.listingId === null || row.storageKey === null || row.sortOrder === null || row.isCover === null) {
          throw new Error("Stored listing image is invalid");
        }
        return [
          {
            id: row.id,
            listingId: row.listingId,
            storageKey: row.storageKey,
            sortOrder: row.sortOrder,
            isCover: row.isCover,
            width: row.width,
            height: row.height,
          },
        ];
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_IMAGES_VIEWED",
          entityType: "LISTING_DUPLICATE_CANDIDATE",
          entityId: id,
          metadata: { listingIds: [candidate.firstId, candidate.secondId] },
        },
      });
      return {
        listing: images.filter((image) => image.listingId === candidate.firstId),
        candidateListing: images.filter((image) => image.listingId === candidate.secondId),
      };
    });
  }

  async listCandidates(principal: AdminPrincipal, query: DuplicateCandidateQuery): Promise<CandidateRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<CandidateRow[]>(Prisma.sql`
        SELECT candidate."id", candidate."listing_id" AS "listingId",
          candidate."candidate_listing_id" AS "candidateListingId",
          candidate."similarity_score"::text AS "similarityScore",
          CASE WHEN candidate."review_status" = 'PENDING'
            AND (candidate."first_match_revision" <> first_listing."duplicate_match_revision"
              OR candidate."second_match_revision" <> second_listing."duplicate_match_revision")
            THEN jsonb_build_object('matchOutdated', true)
            ELSE candidate."matched_signals" END AS "matchedSignals",
          candidate."review_status" AS "status", candidate."rejected_listing_id" AS "rejectedListingId",
          candidate."review_reason" AS "reason", candidate."reviewed_by" AS "reviewedById",
          candidate."reviewed_at" AS "reviewedAt",
          candidate."created_at" AS "createdAt"
        FROM "listing_duplicate_candidates" AS candidate ${joins}
        WHERE ${candidateAccess(principal)}
          ${query.status ? Prisma.sql`AND candidate."review_status" = ${query.status}::duplicate_review_status` : Prisma.empty}
        ORDER BY candidate."created_at" ASC, candidate."id" ASC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_QUEUE_VIEWED",
          entityType: "LISTING_DUPLICATE_CANDIDATE",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            status: query.status ?? null,
            candidateIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async startReview(
    principal: AdminPrincipal,
    id: string,
    input: DuplicateStartReview,
  ): Promise<DuplicateListingReviewResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockCandidate(transaction, principal, id);
      const rows = await transaction.$queryRaw<DuplicateListingReviewResponse[]>(Prisma.sql`
        UPDATE "listings" AS listing SET "status" = 'PENDING_REVIEW', "updated_at" = statement_timestamp()
        WHERE listing."id" = ${input.listingId}::uuid AND listing."status" = 'PUBLISHED'
          AND listing."deleted_at" IS NULL
          AND EXISTS (
            SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
            WHERE candidate."id" = ${id}::uuid AND candidate."review_status" = 'PENDING'
              AND listing."id" IN (candidate."listing_id", candidate."candidate_listing_id")
              AND first_listing."deleted_at" IS NULL AND second_listing."deleted_at" IS NULL
              AND ${candidateAccess(principal)}
          )
        RETURNING listing."id", listing."status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Listing not found or duplicate review unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_LISTING_REVIEW_STARTED",
          entityType: "LISTING",
          entityId: row.id,
          metadata: {
            candidateId: id,
            from: "PUBLISHED",
            to: "PENDING_REVIEW",
            reason: input.reason,
          },
        },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "LISTING_SUBMITTED_FOR_REVIEW",
          entityType: "LISTING",
          entityId: row.id,
          metadata: { source: "DUPLICATE_REVIEW", candidateId: id },
        },
      });
      return row;
    });
  }

  async resolveCandidate(
    principal: AdminPrincipal,
    id: string,
    input: DuplicateCandidateDecision,
  ): Promise<DuplicateCandidateDecisionResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockCandidate(transaction, principal, id);
      if (input.status === "DUPLICATE") {
        const listings = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
          UPDATE "listings" AS listing SET "status" = 'REJECTED', "updated_at" = statement_timestamp()
          WHERE listing."id" = ${input.listingId}::uuid AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
            AND listing."deleted_at" IS NULL
            AND EXISTS (
              SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
              WHERE candidate."id" = ${id}::uuid AND candidate."review_status" = 'PENDING'
                AND listing."id" IN (candidate."listing_id", candidate."candidate_listing_id")
                AND first_listing."deleted_at" IS NULL AND second_listing."deleted_at" IS NULL
                AND ${candidateAccess(principal)}
            )
          RETURNING listing."id"
        `);
        if (!listings[0]) {
          throw new ApplicationError("NOT_FOUND", "Listing not found or duplicate decision unavailable");
        }
      }
      const rejectedId = input.status === "DUPLICATE" ? input.listingId : null;
      const rows = await transaction.$queryRaw<DuplicateCandidateDecisionResponse[]>(Prisma.sql`
        UPDATE "listing_duplicate_candidates" AS target
        SET "review_status" = ${input.status}::duplicate_review_status, "reviewed_by" = ${principal.userId}::uuid,
          "review_reason" = ${input.reason}, "reviewed_at" = statement_timestamp(),
          "rejected_listing_id" = ${rejectedId}::uuid,
          "first_match_revision" = (SELECT "duplicate_match_revision" FROM "listings" WHERE "id" = target."listing_id"),
          "second_match_revision" = (SELECT "duplicate_match_revision" FROM "listings" WHERE "id" = target."candidate_listing_id")
        WHERE target."id" = ${id}::uuid AND target."review_status" = 'PENDING'
          AND EXISTS (SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
            WHERE candidate."id" = target."id" AND ${candidateAccess(principal)})
        RETURNING target."id", target."review_status" AS "status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Duplicate candidate not found or decision unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_CANDIDATE_RESOLVED",
          entityType: "LISTING_DUPLICATE_CANDIDATE",
          entityId: id,
          metadata: { status: input.status, rejectedListingId: rejectedId, reason: input.reason },
        },
      });
      return row;
    });
  }

  async listSellerDecisions(userId: string, query: DuplicatePageQuery): Promise<SellerDecisionRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<SellerDecisionRow[]>(Prisma.sql`
        SELECT candidate."id" AS "candidateId", listing."id" AS "listingId",
          'Confirmed duplicate listing'::text AS "reason", candidate."reviewed_at" AS "reviewedAt"
        FROM "listing_duplicate_candidates" AS candidate
        JOIN "listings" AS listing ON listing."id" = candidate."rejected_listing_id"
        WHERE candidate."review_status" = 'DUPLICATE' AND candidate."review_reason" IS NOT NULL
          AND candidate."reviewed_at" IS NOT NULL AND ${latestCandidate} AND ${sellerAccess(userId)}
        ORDER BY candidate."reviewed_at" DESC, candidate."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SELLER_DUPLICATE_DECISIONS_VIEWED",
          entityType: "LISTING_DUPLICATE_CANDIDATE",
          metadata: { page: query.page, pageSize: query.pageSize },
        },
      });
      return rows;
    });
  }

  async createAppeal(
    userId: string,
    listingId: string,
    input: DuplicateAppealCreate,
  ): Promise<DuplicateAppealResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const locked = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT candidate."id" FROM "listing_duplicate_candidates" AS candidate
        JOIN "listings" AS listing ON listing."id" = candidate."rejected_listing_id"
        WHERE candidate."id" = ${input.candidateId}::uuid AND listing."id" = ${listingId}::uuid
          AND candidate."review_status" = 'DUPLICATE' AND listing."status" = 'REJECTED'
          AND ${latestCandidate} AND ${sellerAccess(userId)}
        FOR UPDATE OF candidate
      `);
      if (!locked[0]) throw new ApplicationError("NOT_FOUND", "Duplicate decision not found or appeal unavailable");
      const listings = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT listing."id" FROM "listings" AS listing
        WHERE listing."id" = ${listingId}::uuid AND listing."status" = 'REJECTED'
          AND ${sellerAccess(userId)}
        FOR UPDATE OF listing
      `);
      if (!listings[0]) {
        throw new ApplicationError("NOT_FOUND", "Duplicate decision not found or appeal unavailable");
      }
      const rows = await transaction.$queryRaw<DuplicateAppealResponse[]>(Prisma.sql`
        INSERT INTO "listing_duplicate_appeals" ("id", "candidate_id", "listing_id", "seller_id", "reason")
        SELECT ${randomUUID()}::uuid, candidate."id", listing."id", ${userId}::uuid, ${input.reason}
        FROM "listing_duplicate_candidates" AS candidate
        JOIN "listings" AS listing ON listing."id" = candidate."rejected_listing_id"
        WHERE candidate."id" = ${input.candidateId}::uuid AND listing."id" = ${listingId}::uuid
          AND candidate."review_status" = 'DUPLICATE' AND listing."status" = 'REJECTED'
          AND ${latestCandidate} AND ${sellerAccess(userId)}
          AND NOT EXISTS (SELECT 1 FROM "listing_duplicate_appeals" AS appeal
            WHERE appeal."candidate_id" = candidate."id" AND appeal."status" = 'PENDING')
        RETURNING "id", "candidate_id" AS "candidateId", "listing_id" AS "listingId", "status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Duplicate decision not found or appeal unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SELLER_DUPLICATE_APPEAL_SUBMITTED",
          entityType: "LISTING_DUPLICATE_APPEAL",
          entityId: row.id,
          metadata: { candidateId: input.candidateId, listingId },
        },
      });
      return row;
    });
  }

  async listAppeals(principal: AdminPrincipal, query: DuplicateAppealQuery): Promise<AppealRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AppealRow[]>(Prisma.sql`
        SELECT appeal."id", appeal."candidate_id" AS "candidateId", appeal."listing_id" AS "listingId",
          appeal."reason", appeal."status", appeal."review_reason" AS "reviewReason",
          appeal."reviewed_by" AS "reviewedById", appeal."reviewed_at" AS "reviewedAt", appeal."created_at" AS "createdAt"
        FROM "listing_duplicate_appeals" AS appeal
        JOIN "listing_duplicate_candidates" AS candidate ON candidate."id" = appeal."candidate_id" ${joins}
        WHERE ${candidateAccess(principal)}
          ${query.status ? Prisma.sql`AND appeal."status" = ${query.status}::duplicate_appeal_status` : Prisma.empty}
        ORDER BY appeal."created_at" ASC, appeal."id" ASC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_APPEALS_VIEWED",
          entityType: "LISTING_DUPLICATE_APPEAL",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            status: query.status ?? null,
            appealIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async listSellerAppeals(userId: string, query: DuplicatePageQuery): Promise<SellerAppealRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<SellerAppealRow[]>(Prisma.sql`
        SELECT appeal."id", appeal."candidate_id" AS "candidateId", appeal."listing_id" AS "listingId",
          appeal."reason", appeal."status", appeal."reviewed_at" AS "reviewedAt", appeal."created_at" AS "createdAt"
        FROM "listing_duplicate_appeals" AS appeal
        JOIN "listings" AS listing ON listing."id" = appeal."listing_id"
        WHERE appeal."seller_id" = ${userId}::uuid AND ${sellerAccess(userId)}
        ORDER BY appeal."created_at" DESC, appeal."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SELLER_DUPLICATE_APPEALS_VIEWED",
          entityType: "LISTING_DUPLICATE_APPEAL",
          metadata: { page: query.page, pageSize: query.pageSize },
        },
      });
      return rows;
    });
  }

  async resolveAppeal(
    principal: AdminPrincipal,
    id: string,
    input: DuplicateAppealDecision,
  ): Promise<DuplicateAppealResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const refs = await transaction.$queryRaw<{ candidateId: string }[]>(Prisma.sql`
        SELECT "candidate_id" AS "candidateId" FROM "listing_duplicate_appeals" WHERE "id" = ${id}::uuid
      `);
      const ref = refs[0];
      if (!ref) throw new ApplicationError("NOT_FOUND", "Duplicate appeal not found or unavailable");
      await lockCandidate(transaction, principal, ref.candidateId);
      const appeals = await transaction.$queryRaw<{ listingId: string }[]>(Prisma.sql`
        SELECT appeal."listing_id" AS "listingId" FROM "listing_duplicate_appeals" AS appeal
        JOIN "listing_duplicate_candidates" AS candidate ON candidate."id" = appeal."candidate_id" ${joins}
        WHERE appeal."id" = ${id}::uuid AND appeal."status" = 'PENDING'
          AND candidate."review_status" = 'DUPLICATE'
          AND candidate."rejected_listing_id" = appeal."listing_id"
          AND ${latestCandidate} AND ${candidateAccess(principal)}
        FOR UPDATE OF appeal
      `);
      const appeal = appeals[0];
      if (!appeal) throw new ApplicationError("NOT_FOUND", "Duplicate appeal not found or unavailable");
      if (input.status === "OVERTURNED") {
        const listings = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
          UPDATE "listings" AS listing SET "status" = 'PENDING_REVIEW', "updated_at" = statement_timestamp()
          WHERE listing."id" = ${appeal.listingId}::uuid AND listing."status" = 'REJECTED'
            AND listing."deleted_at" IS NULL
            AND EXISTS (SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
              WHERE candidate."id" = ${ref.candidateId}::uuid AND ${candidateAccess(principal)})
          RETURNING listing."id"
        `);
        if (!listings[0]) throw new ApplicationError("NOT_FOUND", "Appealed listing is no longer available");
        const candidates = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
          UPDATE "listing_duplicate_candidates" AS target
          SET "review_status" = ${input.outcome}::duplicate_review_status, "reviewed_by" = ${principal.userId}::uuid,
            "review_reason" = ${input.reason}, "reviewed_at" = statement_timestamp(),
            "first_match_revision" = (SELECT "duplicate_match_revision" FROM "listings" WHERE "id" = target."listing_id"),
            "second_match_revision" = (SELECT "duplicate_match_revision" FROM "listings" WHERE "id" = target."candidate_listing_id")
          WHERE target."id" = ${ref.candidateId}::uuid AND target."review_status" = 'DUPLICATE'
            AND EXISTS (SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
              WHERE candidate."id" = target."id" AND ${candidateAccess(principal)})
          RETURNING target."id"
        `);
        if (!candidates[0]) throw new ApplicationError("NOT_FOUND", "Duplicate decision is no longer available");
        await transaction.auditLog.create({
          data: {
            actorUserId: principal.userId,
            action: "LISTING_SUBMITTED_FOR_REVIEW",
            entityType: "LISTING",
            entityId: appeal.listingId,
            metadata: { source: "DUPLICATE_APPEAL", appealId: id },
          },
        });
      }
      const rows = await transaction.$queryRaw<DuplicateAppealResponse[]>(Prisma.sql`
        UPDATE "listing_duplicate_appeals" AS target
        SET "status" = ${input.status}::duplicate_appeal_status, "reviewed_by" = ${principal.userId}::uuid,
          "review_reason" = ${input.reason}, "reviewed_at" = statement_timestamp()
        WHERE target."id" = ${id}::uuid AND target."status" = 'PENDING'
          AND EXISTS (SELECT 1 FROM "listing_duplicate_candidates" AS candidate ${joins}
            WHERE candidate."id" = target."candidate_id" AND ${candidateAccess(principal)})
        RETURNING target."id", target."candidate_id" AS "candidateId", target."listing_id" AS "listingId", target."status"
      `);
      const row = rows[0];
      if (!row) throw new ApplicationError("NOT_FOUND", "Duplicate appeal not found or unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_DUPLICATE_APPEAL_RESOLVED",
          entityType: "LISTING_DUPLICATE_APPEAL",
          entityId: id,
          metadata: {
            status: input.status,
            candidateId: ref.candidateId,
            listingId: appeal.listingId,
            outcome: input.status === "OVERTURNED" ? input.outcome : null,
            reason: input.reason,
          },
        },
      });
      return row;
    });
  }
}
