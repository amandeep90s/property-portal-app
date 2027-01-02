import { Injectable } from "@nestjs/common";

import type { AdminListingQueueQuery, PublicListingQuery, SellerListingListQuery } from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import { type DuplicateMatchListing, scoreDuplicateCandidate } from "@/listings/duplicate-matching.js";
import { needsDuplicateRecheck } from "@/listings/duplicate-recheck.js";

type VersionedMatchListing = DuplicateMatchListing & { duplicateMatchRevision: number };

interface AdminListingQueueRow {
  id: string;
  slug: string;
  title: string;
  purpose: "SALE" | "RENT" | "LEASE" | "PG";
  status: "PENDING_REVIEW" | "UNDER_REVIEW";
  propertyType: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  locality: string | null;
  submittedAt: Date | null;
}

const sellerListingStatusesByGroup = {
  DRAFTS: ["DRAFT"],
  IN_REVIEW: ["PENDING_REVIEW", "UNDER_REVIEW"],
  ACTIVE: ["PUBLISHED", "PAUSED", "SOLD", "RENTED", "LEASED", "EXPIRED", "ARCHIVED"],
  APPEALS: ["REJECTED"],
} as const;

export interface AdminListingReviewRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  purpose: "SALE" | "RENT" | "LEASE" | "PG";
  status: "PENDING_REVIEW" | "UNDER_REVIEW";
  propertyType: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  locality: string | null;
  address: string | null;
  price: bigint | null;
  priceType: "TOTAL" | "MONTHLY" | "YEARLY" | "PER_UNIT" | "PER_BED_MONTH" | "PER_ROOM_MONTH";
  negotiable: boolean;
  areaValue: string | null;
  areaUnit: "SQFT" | "SQYD" | "SQM" | "MARLA" | "KANAL" | "ACRE" | null;
  areaBasis: "CARPET" | "BUILT_UP" | "SUPER_BUILT_UP" | "PLOT" | "UNSPECIFIED";
  bedrooms: number | null;
  bathrooms: number | null;
  furnishing: "UNFURNISHED" | "SEMI_FURNISHED" | "FURNISHED" | "NOT_APPLICABLE" | null;
  photoCount: number;
  identityVerified: boolean;
  authorityAttestedAt: Date | null;
  authorityStatus: "PENDING" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "REVOKED" | "EXPIRED" | null;
  submittedAt: Date | null;
}

interface ListingDecisionRow {
  id: string;
  status: "UNDER_REVIEW" | "PUBLISHED" | "REJECTED";
  reviewedAt: Date;
}

export interface SellerListingLifecycleRow {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "PAUSED" | "SOLD" | "RENTED" | "LEASED" | "EXPIRED";
  expiresAt: Date | null;
  lastConfirmedAvailableAt: Date | null;
  updatedAt: Date;
}

export interface SellerListingRow {
  id: string;
  slug: string;
  title: string;
  purpose: "SALE" | "RENT" | "LEASE" | "PG";
  status:
    | "DRAFT"
    | "PENDING_REVIEW"
    | "UNDER_REVIEW"
    | "PUBLISHED"
    | "REJECTED"
    | "PAUSED"
    | "SOLD"
    | "RENTED"
    | "LEASED"
    | "EXPIRED"
    | "ARCHIVED";
  cityName: string;
  locality: string | null;
  price: bigint | null;
  priceType: "TOTAL" | "MONTHLY" | "YEARLY" | "PER_UNIT" | "PER_BED_MONTH" | "PER_ROOM_MONTH";
  publishedAt: Date | null;
  expiresAt: Date | null;
  lastConfirmedAvailableAt: Date | null;
  updatedAt: Date;
  moderationReason: string | null;
  duplicateCandidateId: string | null;
  duplicateAppealStatus: "PENDING" | "UPHELD" | "OVERTURNED" | null;
  coverImage: { url: string; expiresInSeconds: number | null } | null;
}

type SellerListingLifecycleAction =
  "renew" | "mark-sold" | "mark-rented" | "mark-leased" | "pause" | "confirm-availability";

const publicListingDetailsSelect = {
  availabilityDate: true,
  depositAmountInr: true,
  maintenanceAmountInr: true,
  maintenanceIncluded: true,
  brokerageAmountInr: true,
  brokerageDisclosure: true,
  pgPriceBasis: true,
  pgSharingCapacity: true,
  pgMeals: true,
} as const;

const listingCity = {
  countryCode: Prisma.sql`listing."country_code"`,
  stateCode: Prisma.sql`listing."state_code"`,
  cityName: Prisma.sql`listing."city_name"`,
};

export const publicListingSelect = {
  id: true,
  slug: true,
  images: {
    where: { isCover: true },
    select: { storageKey: true },
    take: 1,
  },
  title: true,
  description: true,
  purpose: true,
  propertyType: { select: { name: true } },
  countryCode: true,
  countryName: true,
  stateCode: true,
  stateName: true,
  cityName: true,
  locality: { select: { name: true } },
  price: true,
  priceType: true,
  negotiable: true,
  areaValue: true,
  areaUnit: true,
  areaBasis: true,
  bedrooms: true,
  bathrooms: true,
  furnishing: true,
  publishedAt: true,
} as const;

export function publicListingWhere(now: Date): Prisma.ListingWhereInput {
  return {
    status: "PUBLISHED",
    deletedAt: null,
    OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    seller: { is: { status: "ACTIVE", deletedAt: null } },
  };
}

@Injectable()
export class PrismaListingPublicationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listSellerListings(
    userId: string,
    query: SellerListingListQuery,
  ): Promise<{ rows: SellerListingRow[]; total: number }> {
    return this.prisma.client.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
        SELECT "status", "email_verified_at" AS "emailVerifiedAt"
        FROM "users" WHERE "id" = ${userId}::uuid FOR SHARE
      `;
      if (!users[0] || users[0].status !== "ACTIVE" || !users[0].emailVerifiedAt) {
        throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      }
      const roles = await transaction.$queryRaw<{ role: string }[]>`
        SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
      `;
      if (
        roles.some((item) => item.role === "ADMIN") ||
        !roles.some((item) => item.role === "OWNER" || item.role === "DEALER")
      ) {
        throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
      }

      const where: Prisma.ListingWhereInput = {
        sellerUserId: userId,
        deletedAt: null,
        ...(query.group ? { status: { in: [...sellerListingStatusesByGroup[query.group]] } } : {}),
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: "insensitive" } },
                { slug: { contains: query.q, mode: "insensitive" } },
                { cityName: { contains: query.q, mode: "insensitive" } },
                { locality: { is: { name: { contains: query.q, mode: "insensitive" } } } },
              ],
            }
          : {}),
      };
      const [total, listings] = await Promise.all([
        transaction.listing.count({ where }),
        transaction.listing.findMany({
          where,
          select: {
            id: true,
            slug: true,
            title: true,
            purpose: true,
            status: true,
            cityName: true,
            locality: { select: { name: true } },
            price: true,
            priceType: true,
            publishedAt: true,
            expiresAt: true,
            lastConfirmedAvailableAt: true,
            updatedAt: true,
          },
          orderBy:
            query.sort === "UPDATED_ASC"
              ? [{ updatedAt: "asc" }, { id: "asc" }]
              : query.sort === "TITLE_ASC"
                ? [{ title: "asc" }, { id: "asc" }]
                : query.sort === "TITLE_DESC"
                  ? [{ title: "desc" }, { id: "desc" }]
                  : [{ updatedAt: "desc" }, { id: "desc" }],
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize + 1,
        }),
      ]);
      const listingIds = listings.slice(0, query.pageSize).map((listing) => listing.id);
      if (listingIds.length === 0) return { rows: [], total };

      const rejectedAudits = await transaction.auditLog.findMany({
        where: {
          entityType: "LISTING",
          entityId: { in: listingIds },
          action: "ADMIN_LISTING_REJECTED",
        },
        select: { entityId: true, metadata: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      });
      const auditReasons = new Map<string, string>();
      for (const audit of rejectedAudits) {
        if (audit.entityId && !auditReasons.has(audit.entityId)) {
          const metadata = audit.metadata;
          if (metadata !== null && typeof metadata === "object" && !Array.isArray(metadata)) {
            const reason = metadata.reason;
            if (typeof reason === "string") auditReasons.set(audit.entityId, reason);
          }
        }
      }

      const duplicateDecisions = await transaction.$queryRaw<
        {
          candidateId: string;
          listingId: string;
          reason: string | null;
          appealStatus: "PENDING" | "UPHELD" | "OVERTURNED" | null;
        }[]
      >(Prisma.sql`
        SELECT candidate."id" AS "candidateId", candidate."rejected_listing_id" AS "listingId",
          candidate."review_reason" AS "reason", appeal."status" AS "appealStatus"
        FROM "listing_duplicate_candidates" AS candidate
        LEFT JOIN LATERAL (
          SELECT "status" FROM "listing_duplicate_appeals"
          WHERE "candidate_id" = candidate."id"
          ORDER BY "created_at" DESC, "id" DESC
          LIMIT 1
        ) AS appeal ON TRUE
        WHERE candidate."rejected_listing_id" IN (${Prisma.join(listingIds.map((id) => Prisma.sql`${id}::uuid`))})
          AND candidate."review_status" = 'DUPLICATE'
          AND NOT EXISTS (
            SELECT 1 FROM "listing_duplicate_candidates" AS newer
            WHERE newer."listing_id" = candidate."listing_id"
              AND newer."candidate_listing_id" = candidate."candidate_listing_id"
              AND newer."generation" > candidate."generation"
          )
        ORDER BY candidate."reviewed_at" DESC NULLS LAST, candidate."id" DESC
      `);
      const duplicateByListing = new Map(duplicateDecisions.map((decision) => [decision.listingId, decision]));

      const rows = listings.slice(0, query.pageSize).map((listing) => {
        const duplicate = duplicateByListing.get(listing.id);
        return {
          ...listing,
          locality: listing.locality?.name ?? null,
          moderationReason: duplicate?.reason ?? auditReasons.get(listing.id) ?? null,
          duplicateCandidateId: duplicate?.candidateId ?? null,
          duplicateAppealStatus: duplicate?.appealStatus ?? null,
          coverImage: null,
        };
      });
      return { rows, total };
    });
  }

  async submit(userId: string, id: string, attestationVersion: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const seller = await transaction.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid
          AND "status" = 'ACTIVE' AND "email_verified_at" IS NOT NULL
          AND "phone_verified_at" IS NOT NULL FOR UPDATE
      `;
      if (!seller[0]) {
        throw new ApplicationError("INVALID_INPUT", "A verified phone number is required to submit a listing");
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

      const rows = await transaction.$queryRaw<
        {
          id: string;
          title: string;
          description: string;
          price: bigint | null;
          areaValue: string | null;
          areaUnit: string | null;
          areaBasis: string;
          localityId: string | null;
          status: string;
          cityName: string;
        }[]
      >`
        SELECT listing."id", listing."title", listing."description", listing."price",
          listing."area_value"::text AS "areaValue", listing."area_unit" AS "areaUnit",
          listing."area_basis" AS "areaBasis", listing."locality_id" AS "localityId",
          listing."status", listing."city_name" AS "cityName"
        FROM "listings" AS listing
        WHERE listing."id" = ${id}::uuid AND listing."seller_user_id" = ${userId}::uuid
          AND listing."status" = 'DRAFT' AND listing."deleted_at" IS NULL
        FOR UPDATE
      `;
      const listing = rows[0];
      if (!listing) throw new ApplicationError("NOT_FOUND", "Listing draft not found");

      const missing: string[] = [];
      if (listing.description.trim().length < 20) missing.push("description");
      if (listing.price === null) missing.push("price");
      if (!listing.areaValue || !listing.areaUnit || listing.areaBasis === "UNSPECIFIED") {
        missing.push("area");
      }
      if (!listing.localityId) missing.push("locality");

      const evidence = await transaction.$queryRaw<
        {
          identityVerified: boolean;
          hasImage: boolean;
        }[]
      >`
        SELECT
          EXISTS (
            SELECT 1 FROM "user_verifications" AS verification
            WHERE verification."user_id" = ${userId}::uuid
              AND verification."verification_type" = 'IDENTITY'
              AND verification."status" = 'VERIFIED'
              AND (verification."expires_at" IS NULL OR verification."expires_at" > statement_timestamp())
          ) AS "identityVerified",
          EXISTS (
            SELECT 1 FROM "listing_images" AS image WHERE image."listing_id" = ${id}::uuid
          ) AS "hasImage"
      `;
      if (!evidence[0]?.identityVerified) missing.push("verified identity");
      if (!evidence[0]?.hasImage) missing.push("at least one property photo");
      if (missing.length) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Complete the listing requirements before submitting for review",
          missing.map((requirement) => ({
            path: requirement,
            message: "This requirement must be completed",
          })),
        );
      }

      const updated = await transaction.listing.update({
        where: { id },
        data: {
          status: "PENDING_REVIEW",
          authorityAttestedAt: new Date(),
          authorityAttestationVersion: attestationVersion,
        },
        select: { id: true, status: true, updatedAt: true },
      });
      await this.generateDuplicateCandidates(transaction, id);
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_SUBMITTED_FOR_REVIEW",
          entityType: "LISTING",
          entityId: id,
          metadata: {
            from: "DRAFT",
            to: "PENDING_REVIEW",
            authorityAttested: true,
            authorityAttestationVersion: attestationVersion,
          },
        },
      });
      return updated;
    });
  }

  private async generateDuplicateCandidates(transaction: Prisma.TransactionClient, listingId: string): Promise<void> {
    const currentRows = await transaction.$queryRaw<VersionedMatchListing[]>`
      SELECT listing."id", listing."seller_user_id" AS "sellerUserId",
        listing."title", listing."description", listing."purpose"::text AS "purpose",
        listing."property_type_id" AS "propertyTypeId", listing."country_code" AS "countryCode",
        listing."state_code" AS "stateCode", listing."city_name" AS "cityName",
        listing."locality_id" AS "localityId", listing."area_value"::text AS "areaValue",
        listing."area_sqm_normalized"::text AS "areaSqmNormalized",
        listing."area_unit"::text AS "areaUnit", listing."area_basis"::text AS "areaBasis",
        listing."duplicate_match_revision" AS "duplicateMatchRevision",
        ARRAY(
          SELECT image."perceptual_hash" FROM "listing_images" AS image
          WHERE image."listing_id" = listing."id" AND image."perceptual_hash" IS NOT NULL
        ) AS "imageHashes"
      FROM "listings" AS listing
      WHERE listing."id" = ${listingId}::uuid AND listing."deleted_at" IS NULL
    `;
    const submitted = currentRows[0];
    if (!submitted) throw new Error("Submitted listing disappeared before duplicate matching");

    const candidates = await transaction.$queryRaw<VersionedMatchListing[]>`
      SELECT listing."id", listing."seller_user_id" AS "sellerUserId",
        listing."title", listing."description", listing."purpose"::text AS "purpose",
        listing."property_type_id" AS "propertyTypeId", listing."country_code" AS "countryCode",
        listing."state_code" AS "stateCode", listing."city_name" AS "cityName",
        listing."locality_id" AS "localityId", listing."area_value"::text AS "areaValue",
        listing."area_sqm_normalized"::text AS "areaSqmNormalized",
        listing."area_unit"::text AS "areaUnit", listing."area_basis"::text AS "areaBasis",
        listing."duplicate_match_revision" AS "duplicateMatchRevision",
        ARRAY(
          SELECT image."perceptual_hash" FROM "listing_images" AS image
          WHERE image."listing_id" = listing."id" AND image."perceptual_hash" IS NOT NULL
        ) AS "imageHashes"
      FROM "listings" AS listing
      WHERE listing."id" <> ${listingId}::uuid
        AND listing."country_code" = ${submitted.countryCode}
        AND listing."state_code" = ${submitted.stateCode}
        AND listing."city_name" = ${submitted.cityName}
        AND listing."purpose" = ${submitted.purpose}::property_purpose
        AND listing."property_type_id" = ${submitted.propertyTypeId}::uuid
        AND listing."status" IN ('PUBLISHED', 'PENDING_REVIEW', 'UNDER_REVIEW')
        AND listing."deleted_at" IS NULL
      ORDER BY listing."created_at" DESC, listing."id" DESC
      LIMIT 500
    `;

    await transaction.$queryRaw`
      SELECT "id" FROM "listing_duplicate_candidates"
      WHERE "listing_id" = ${listingId}::uuid OR "candidate_listing_id" = ${listingId}::uuid
      ORDER BY "id" FOR UPDATE
    `;
    const history = await transaction.$queryRaw<
      {
        id: string;
        listingId: string;
        candidateListingId: string;
        generation: number;
        status: string;
        rejectedListingId: string | null;
        firstMatchRevision: number;
        secondMatchRevision: number;
        firstRevision: number;
        secondRevision: number;
        hasPendingAppeal: boolean;
      }[]
    >`
      SELECT DISTINCT ON (candidate."listing_id", candidate."candidate_listing_id")
        candidate."id", candidate."listing_id" AS "listingId", candidate."candidate_listing_id" AS "candidateListingId",
        candidate."generation", candidate."review_status"::text AS "status",
        candidate."rejected_listing_id" AS "rejectedListingId",
        candidate."first_match_revision" AS "firstMatchRevision",
        candidate."second_match_revision" AS "secondMatchRevision",
        first_listing."duplicate_match_revision" AS "firstRevision",
        second_listing."duplicate_match_revision" AS "secondRevision",
        EXISTS (
          SELECT 1 FROM "listing_duplicate_appeals" AS appeal
          JOIN "listing_duplicate_candidates" AS prior ON prior."id" = appeal."candidate_id"
          WHERE prior."listing_id" = candidate."listing_id"
            AND prior."candidate_listing_id" = candidate."candidate_listing_id"
            AND appeal."status" = 'PENDING'
        ) AS "hasPendingAppeal"
      FROM "listing_duplicate_candidates" AS candidate
      JOIN "listings" AS first_listing ON first_listing."id" = candidate."listing_id"
      JOIN "listings" AS second_listing ON second_listing."id" = candidate."candidate_listing_id"
      WHERE candidate."listing_id" = ${listingId}::uuid OR candidate."candidate_listing_id" = ${listingId}::uuid
      ORDER BY candidate."listing_id", candidate."candidate_listing_id", candidate."generation" DESC
    `;
    const pairKey = (first: string, second: string) => `${first}:${second}`;
    const previous = new Map(history.map((item) => [pairKey(item.listingId, item.candidateListingId), item]));
    const matches = new Map(
      candidates.flatMap((candidate) => {
        const match = scoreDuplicateCandidate(submitted, candidate);
        if (!match) return [];
        const [firstId, secondId] = [submitted.id, candidate.id].sort();
        return [
          [
            pairKey(firstId, secondId),
            {
              listingId: firstId,
              candidateListingId: secondId,
              similarityScore: match.similarityScore,
              matchedSignals: match.matchedSignals,
              firstMatchRevision:
                firstId === submitted.id ? submitted.duplicateMatchRevision : candidate.duplicateMatchRevision,
              secondMatchRevision:
                secondId === submitted.id ? submitted.duplicateMatchRevision : candidate.duplicateMatchRevision,
            },
          ] as const,
        ];
      }),
    );

    const rows: Prisma.ListingDuplicateCandidateCreateManyInput[] = [...matches].flatMap(([key, match]) =>
      previous.has(key) ? [] : [{ ...match, generation: 0 }],
    );
    for (const prior of history) {
      if (!needsDuplicateRecheck(prior)) continue;
      if (prior.hasPendingAppeal) {
        throw new ApplicationError(
          "CONFLICT",
          "A duplicate appeal must be resolved before this listing can be submitted",
        );
      }
      if (prior.status === "DUPLICATE" && prior.rejectedListingId) {
        const reopened = await transaction.$queryRaw<{ id: string }[]>`
          UPDATE "listings" SET "status" = 'PENDING_REVIEW', "updated_at" = statement_timestamp()
          WHERE "id" = ${prior.rejectedListingId}::uuid AND "status" = 'REJECTED' AND "deleted_at" IS NULL
          RETURNING "id"
        `;
        if (reopened[0]) {
          await transaction.auditLog.create({
            data: {
              actorUserId: submitted.sellerUserId,
              action: "LISTING_SUBMITTED_FOR_REVIEW",
              entityType: "LISTING",
              entityId: reopened[0].id,
              metadata: { source: "DUPLICATE_MATERIAL_REVIEW", candidateId: prior.id },
            },
          });
        }
      }
      const match = matches.get(pairKey(prior.listingId, prior.candidateListingId));
      rows.push({
        listingId: prior.listingId,
        candidateListingId: prior.candidateListingId,
        generation: prior.generation + 1,
        firstMatchRevision: prior.firstRevision,
        secondMatchRevision: prior.secondRevision,
        similarityScore: match?.similarityScore ?? 0,
        matchedSignals: match?.matchedSignals ?? { matchOutdated: true },
      });
    }

    if (rows.length) {
      await transaction.listingDuplicateCandidate.createMany({
        data: rows,
        skipDuplicates: true,
      });
    }
  }

  async listQueue(
    principal: AdminPrincipal,
    { page, pageSize, status }: AdminListingQueueQuery,
  ): Promise<AdminListingQueueRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminListingQueueRow[]>(Prisma.sql`
        SELECT listing."id", listing."slug", listing."title", listing."purpose", listing."status",
          property_type."name" AS "propertyType", listing."country_code" AS "countryCode",
          listing."state_code" AS "stateCode", listing."city_name" AS "cityName",
          locality."name" AS "locality", submission."created_at" AS "submittedAt"
        FROM "listings" AS listing
        JOIN "property_types" AS property_type ON property_type."id" = listing."property_type_id"
        LEFT JOIN "localities" AS locality ON locality."id" = listing."locality_id"
        LEFT JOIN LATERAL (
          SELECT audit."created_at"
          FROM "audit_logs" AS audit
          WHERE audit."entity_type" = 'LISTING' AND audit."entity_id" = listing."id"
            AND audit."action" = 'LISTING_SUBMITTED_FOR_REVIEW'
          ORDER BY audit."created_at" DESC LIMIT 1
        ) AS submission ON true
        WHERE listing."deleted_at" IS NULL
          AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
          AND (${status ?? null}::listing_status IS NULL OR listing."status" = ${status ?? null}::listing_status)
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        ORDER BY submission."created_at" ASC NULLS LAST, listing."id" ASC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_QUEUE_VIEWED",
          entityType: "LISTING",
          metadata: {
            page,
            pageSize,
            status: status ?? null,
            listingIds: rows.map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async findForReview(principal: AdminPrincipal, id: string): Promise<AdminListingReviewRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminListingReviewRow[]>(Prisma.sql`
        SELECT listing."id", listing."slug", listing."title", listing."description",
          listing."purpose", listing."status", property_type."name" AS "propertyType",
          listing."country_code" AS "countryCode", listing."state_code" AS "stateCode",
          listing."city_name" AS "cityName", locality."name" AS "locality", listing."address",
          listing."price", listing."price_type" AS "priceType", listing."negotiable",
          listing."area_value"::text AS "areaValue", listing."area_unit" AS "areaUnit",
          listing."area_basis" AS "areaBasis", listing."bedrooms", listing."bathrooms",
          listing."furnishing",
          (SELECT count(*)::int FROM "listing_images" AS image
            WHERE image."listing_id" = listing."id") AS "photoCount",
          listing."authority_attested_at" AS "authorityAttestedAt",
          EXISTS (
            SELECT 1 FROM "user_verifications" AS verification
            WHERE verification."user_id" = listing."seller_user_id"
              AND verification."verification_type" = 'IDENTITY'
              AND verification."status" = 'VERIFIED'
              AND (verification."expires_at" IS NULL OR verification."expires_at" > statement_timestamp())
          ) AS "identityVerified",
          (
            SELECT listing_authorization."status"::text
            FROM "listing_authorizations" AS listing_authorization
            WHERE listing_authorization."listing_id" = listing."id"
            ORDER BY listing_authorization."created_at" DESC LIMIT 1
          ) AS "authorityStatus",
          submission."created_at" AS "submittedAt"
        FROM "listings" AS listing
        JOIN "property_types" AS property_type ON property_type."id" = listing."property_type_id"
        LEFT JOIN "localities" AS locality ON locality."id" = listing."locality_id"
        LEFT JOIN LATERAL (
          SELECT audit."created_at"
          FROM "audit_logs" AS audit
          WHERE audit."entity_type" = 'LISTING' AND audit."entity_id" = listing."id"
            AND audit."action" = 'LISTING_SUBMITTED_FOR_REVIEW'
          ORDER BY audit."created_at" DESC LIMIT 1
        ) AS submission ON true
        WHERE listing."id" = ${id}::uuid AND listing."deleted_at" IS NULL
          AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or unavailable for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_REVIEW_VIEWED",
          entityType: "LISTING",
          entityId: id,
        },
      });
      return row;
    });
  }

  async startReview(principal: AdminPrincipal, id: string): Promise<ListingDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingDecisionRow[]>(Prisma.sql`
        UPDATE "listings" AS listing
        SET "status" = 'UNDER_REVIEW', "updated_at" = statement_timestamp()
        WHERE listing."id" = ${id}::uuid AND listing."status" = 'PENDING_REVIEW'
          AND listing."deleted_at" IS NULL
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        RETURNING listing."id", listing."status", listing."updated_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or not available for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_REVIEW_STARTED",
          entityType: "LISTING",
          entityId: id,
          metadata: { from: "PENDING_REVIEW", to: "UNDER_REVIEW" },
        },
      });
      return row;
    });
  }

  async approve(
    principal: AdminPrincipal,
    id: string,
    listingLifetimeDays: number,
    beforeCommit: (listingId: string) => Promise<void>,
  ): Promise<ListingDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingDecisionRow[]>(Prisma.sql`
        UPDATE "listings" AS listing
        SET "status" = 'PUBLISHED', "published_at" = statement_timestamp(),
          "expires_at" = statement_timestamp() + (${listingLifetimeDays} * INTERVAL '1 day'),
          "last_confirmed_available_at" = statement_timestamp(),
          "updated_at" = statement_timestamp()
        WHERE listing."id" = ${id}::uuid AND listing."status" = 'UNDER_REVIEW'
          AND listing."deleted_at" IS NULL
          AND EXISTS (
            SELECT 1 FROM "users" AS seller
            WHERE seller."id" = listing."seller_user_id" AND seller."status" = 'ACTIVE'
              AND seller."email_verified_at" IS NOT NULL AND seller."phone_verified_at" IS NOT NULL
              AND seller."deleted_at" IS NULL
              AND EXISTS (
                SELECT 1 FROM "user_roles" AS seller_role
                WHERE seller_role."user_id" = seller."id" AND seller_role."role" IN ('OWNER', 'DEALER')
              )
              AND NOT EXISTS (
                SELECT 1 FROM "user_roles" AS admin_role
                WHERE admin_role."user_id" = seller."id" AND admin_role."role" = 'ADMIN'
              )
          )
          AND EXISTS (
            SELECT 1 FROM "user_verifications" AS verification
            WHERE verification."user_id" = listing."seller_user_id"
              AND verification."verification_type" = 'IDENTITY'
              AND verification."status" = 'VERIFIED'
              AND (verification."expires_at" IS NULL OR verification."expires_at" > statement_timestamp())
          )
          AND (
            listing."authority_attested_at" IS NOT NULL
            OR EXISTS (
              SELECT 1 FROM "listing_authorizations" AS listing_authorization
              WHERE listing_authorization."listing_id" = listing."id" AND listing_authorization."status" = 'APPROVED'
                AND (listing_authorization."expires_at" IS NULL OR listing_authorization."expires_at" > statement_timestamp())
            )
          )
          AND EXISTS (SELECT 1 FROM "listing_images" AS image WHERE image."listing_id" = listing."id")
          AND NOT EXISTS (
            SELECT 1 FROM "listing_duplicate_candidates" AS candidate
            WHERE candidate."review_status" = 'PENDING'
              AND listing."id" IN (candidate."listing_id", candidate."candidate_listing_id")
              AND EXISTS (
                SELECT 1 FROM "listings" AS other_listing
                WHERE other_listing."id" = CASE
                  WHEN candidate."listing_id" = listing."id" THEN candidate."candidate_listing_id"
                  ELSE candidate."listing_id"
                END AND other_listing."deleted_at" IS NULL
              )
          )
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        RETURNING listing."id", listing."status", listing."published_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or publication requirements are no longer met");
      }
      await beforeCommit(row.id);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_PUBLISHED",
          entityType: "LISTING",
          entityId: id,
          metadata: {
            from: "UNDER_REVIEW",
            to: "PUBLISHED",
            listingLifetimeDays,
          },
        },
      });
      return row;
    });
  }

  async renew(userId: string, id: string): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "renew");
  }

  async markSold(userId: string, id: string): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "mark-sold");
  }

  async markRented(userId: string, id: string): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "mark-rented");
  }

  async markLeased(userId: string, id: string): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "mark-leased");
  }

  async pause(userId: string, id: string): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "pause");
  }

  async confirmAvailability(
    userId: string,
    id: string,
    beforeCommit: (listingId: string) => Promise<void>,
  ): Promise<SellerListingLifecycleRow> {
    return this.updateSellerListing(userId, id, "confirm-availability", beforeCommit);
  }

  private async updateSellerListing(
    userId: string,
    id: string,
    action: SellerListingLifecycleAction,
    beforeCommit?: (listingId: string) => Promise<void>,
  ): Promise<SellerListingLifecycleRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
        SELECT "status", "email_verified_at" AS "emailVerifiedAt"
        FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
      if (!users[0] || users[0].status !== "ACTIVE" || !users[0].emailVerifiedAt) {
        throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      }
      const roles = await transaction.$queryRaw<{ role: string }[]>`
        SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
      `;
      if (
        roles.some((item) => item.role === "ADMIN") ||
        !roles.some((item) => item.role === "OWNER" || item.role === "DEALER")
      ) {
        throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
      }

      const listings = await transaction.$queryRaw<
        {
          id: string;
          status: string;
          purpose: string;
          expiresAt: Date | null;
          isExpired: boolean;
        }[]
      >`
        SELECT "id", "status", "purpose", "expires_at" AS "expiresAt",
          ("expires_at" IS NOT NULL AND "expires_at" <= statement_timestamp()) AS "isExpired"
        FROM "listings"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${userId}::uuid
          AND "deleted_at" IS NULL
        FOR UPDATE
      `;
      const listing = listings[0];
      if (!listing) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or not owned by the current user");
      }

      let status: SellerListingLifecycleRow["status"];
      let actionName: string;
      let data: Prisma.ListingUpdateInput;
      let transitionFrom = listing.status;
      if (action === "renew") {
        const timeExpired = listing.isExpired && (listing.status === "PUBLISHED" || listing.status === "PAUSED");
        if (listing.status !== "EXPIRED" && !timeExpired) {
          throw new ApplicationError("INVALID_INPUT", "Only an expired listing can be renewed");
        }
        if (timeExpired) transitionFrom = "EXPIRED";
        status = "DRAFT";
        actionName = "LISTING_RENEWED";
        data = {
          status,
          publishedAt: null,
          expiresAt: null,
          lastConfirmedAvailableAt: null,
          soldAt: null,
        };
      } else if (action === "pause") {
        if (listing.status !== "PUBLISHED" || listing.isExpired) {
          throw new ApplicationError("INVALID_INPUT", "Only a non-expired published listing can be paused");
        }
        status = "PAUSED";
        actionName = "LISTING_PAUSED";
        data = { status };
      } else if (action === "confirm-availability") {
        if (!["PUBLISHED", "PAUSED"].includes(listing.status) || listing.isExpired) {
          throw new ApplicationError(
            "INVALID_INPUT",
            "Only a non-expired published or paused listing can be confirmed",
          );
        }
        status = "PUBLISHED";
        actionName = "LISTING_AVAILABILITY_CONFIRMED";
        data = { status, lastConfirmedAvailableAt: new Date() };
      } else {
        if (!["PUBLISHED", "PAUSED"].includes(listing.status) || listing.isExpired) {
          throw new ApplicationError("INVALID_INPUT", "Only a non-expired published or paused listing can be closed");
        }
        if (action === "mark-sold") {
          if (listing.purpose !== "SALE") {
            throw new ApplicationError("INVALID_INPUT", "Only a sale listing can be marked sold");
          }
          status = "SOLD";
          actionName = "LISTING_MARKED_SOLD";
          data = { status, soldAt: new Date() };
        } else if (action === "mark-rented") {
          if (listing.purpose !== "RENT" && listing.purpose !== "PG") {
            throw new ApplicationError("INVALID_INPUT", "Only a rental or PG listing can be marked rented");
          }
          status = "RENTED";
          actionName = "LISTING_MARKED_RENTED";
          data = { status };
        } else {
          if (listing.purpose !== "LEASE") {
            throw new ApplicationError("INVALID_INPUT", "Only a lease listing can be marked leased");
          }
          status = "LEASED";
          actionName = "LISTING_MARKED_LEASED";
          data = { status };
        }
      }

      const updated = await transaction.listing.update({
        where: { id },
        data,
        select: {
          id: true,
          status: true,
          expiresAt: true,
          lastConfirmedAvailableAt: true,
          updatedAt: true,
        },
      });
      if (beforeCommit) await beforeCommit(updated.id);
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: actionName,
          entityType: "LISTING",
          entityId: id,
          metadata: { from: transitionFrom, to: status },
        },
      });
      return { ...updated, status };
    });
  }

  async reject(principal: AdminPrincipal, id: string, reason: string): Promise<ListingDecisionRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<ListingDecisionRow[]>(Prisma.sql`
        UPDATE "listings" AS listing
        SET "status" = 'REJECTED', "updated_at" = statement_timestamp()
        WHERE listing."id" = ${id}::uuid AND listing."status" = 'UNDER_REVIEW'
          AND listing."deleted_at" IS NULL
          AND ${adminPermissionPredicate(principal, "LISTING_MODERATION", listingCity)}
        RETURNING listing."id", listing."status", listing."updated_at" AS "reviewedAt"
      `);
      const row = rows[0];
      if (!row) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or not available for review");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LISTING_REJECTED",
          entityType: "LISTING",
          entityId: id,
          metadata: { from: "UNDER_REVIEW", to: "REJECTED", reason },
        },
      });
      return row;
    });
  }

  async listPublic(query: PublicListingQuery) {
    const where: Prisma.ListingWhereInput = {
      ...publicListingWhere(new Date()),
      ...(query.purpose ? { purpose: query.purpose } : {}),
      ...(query.propertyTypeId ? { propertyTypeId: query.propertyTypeId } : {}),
      ...(query.countryCode ? { countryCode: query.countryCode } : {}),
      ...(query.stateCode ? { stateCode: query.stateCode } : {}),
      ...(query.cityName ? { cityName: { equals: query.cityName, mode: "insensitive" } } : {}),
      ...(query.localityId ? { localityId: query.localityId } : {}),
      ...(query.bedrooms === undefined ? {} : { bedrooms: query.bedrooms }),
      ...(query.minPrice || query.maxPrice
        ? {
            price: {
              ...(query.minPrice ? { gte: BigInt(query.minPrice) } : {}),
              ...(query.maxPrice ? { lte: BigInt(query.maxPrice) } : {}),
            },
          }
        : {}),
      ...(query.minAreaSqm || query.maxAreaSqm
        ? {
            areaSqmNormalized: {
              ...(query.minAreaSqm ? { gte: new Prisma.Decimal(query.minAreaSqm) } : {}),
              ...(query.maxAreaSqm ? { lte: new Prisma.Decimal(query.maxAreaSqm) } : {}),
            },
          }
        : {}),
    };
    const orderBy: Prisma.ListingOrderByWithRelationInput[] =
      query.sort === "price_asc"
        ? [{ price: { sort: "asc", nulls: "last" } }, { id: "asc" }]
        : query.sort === "price_desc"
          ? [{ price: { sort: "desc", nulls: "last" } }, { id: "asc" }]
          : [{ publishedAt: "desc" }, { id: "desc" }];
    return this.prisma.client.listing.findMany({
      where,
      select: publicListingSelect,
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
    });
  }

  async listPublicForSeller(username: string, query: Pick<PublicListingQuery, "page" | "pageSize">) {
    const now = new Date();
    const where: Prisma.ListingWhereInput = {
      ...publicListingWhere(now),
      seller: { is: { status: "ACTIVE", deletedAt: null, profile: { is: { username } } } },
    };
    const [rows, totalCount] = await this.prisma.client.$transaction([
      this.prisma.client.listing.findMany({
        where,
        select: publicListingSelect,
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
      }),
      this.prisma.client.listing.count({ where }),
    ]);
    return { rows, totalCount };
  }

  async findPublic(slug: string) {
    const row = await this.prisma.client.listing.findFirst({
      where: {
        slug,
        ...publicListingWhere(new Date()),
      },
      select: {
        ...publicListingSelect,
        details: { select: publicListingDetailsSelect },
        seller: { select: { profile: { select: { username: true, fullName: true } } } },
      },
    });
    if (!row) throw new ApplicationError("NOT_FOUND", "Listing not found");
    return row;
  }
}
