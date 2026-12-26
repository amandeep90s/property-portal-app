import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import {
  type AdminGoodsDuplicateDecision,
  adminGoodsDuplicateDecisionSchema,
  adminGoodsDuplicateListResponseSchema,
  type AdminGoodsDuplicateQuery,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const duplicatePair = Prisma.sql`
  source."id" <> candidate."id"
  AND source."deleted_at" IS NULL AND candidate."deleted_at" IS NULL
  AND source."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
  AND candidate."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW', 'PUBLISHED', 'PAUSED')
  AND (candidate."status" IN ('PUBLISHED', 'PAUSED') OR source."id" < candidate."id")
  AND source."country_code" = candidate."country_code"
  AND source."state_code" = candidate."state_code"
  AND source."city_name" = candidate."city_name"
  AND source."category_details"->>'category' = candidate."category_details"->>'category'
  AND source."offer"->>'type' = candidate."offer"->>'type'
  AND (candidate."status" NOT IN ('PUBLISHED', 'PAUSED')
    OR candidate."expires_at" > statement_timestamp())
  AND (
    lower(regexp_replace(trim(source."title"), '[[:space:]]+', ' ', 'g')) =
      lower(regexp_replace(trim(candidate."title"), '[[:space:]]+', ' ', 'g'))
    OR EXISTS (
      WITH source_words AS (
        SELECT DISTINCT word
        FROM regexp_split_to_table(lower(source."title"), '[[:space:][:punct:]]+') AS words(word)
        WHERE length(word) >= 3
      ), candidate_words AS (
        SELECT DISTINCT word
        FROM regexp_split_to_table(lower(candidate."title"), '[[:space:][:punct:]]+') AS words(word)
        WHERE length(word) >= 3
      ), counts AS (
        SELECT (SELECT count(*) FROM source_words) AS source_count,
          (SELECT count(*) FROM candidate_words) AS candidate_count,
          (SELECT count(*) FROM source_words JOIN candidate_words USING (word)) AS shared_count
      )
      SELECT 1 FROM counts
      WHERE shared_count >= 2
        AND shared_count * 3 >= source_count * 2
        AND shared_count * 3 >= candidate_count * 2
    )
  )
`;

function listingPayload(alias: "source" | "candidate"): Prisma.Sql {
  const listing = Prisma.raw(alias);
  return Prisma.sql`jsonb_build_object(
    'id', ${listing}."id", 'title', ${listing}."title",
    'description', ${listing}."description", 'condition', ${listing}."condition",
    'categoryDetails', ${listing}."category_details", 'offer', ${listing}."offer",
    'cityName', ${listing}."city_name", 'stateName', ${listing}."state_name",
    'status', ${listing}."status"::text, 'revision', ${listing}."duplicate_match_revision",
    'updatedAt', to_char(${listing}."updated_at" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  )`;
}

@Injectable()
export class GoodsDuplicatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AuthPrincipal, query: AdminGoodsDuplicateQuery) {
    const admin = requireAdminPrincipal(principal);
    const permission = adminPermissionPredicate(admin, "LISTING_MODERATION", {
      countryCode: Prisma.sql`source."country_code"`,
      stateCode: Prisma.sql`source."state_code"`,
      cityName: Prisma.sql`source."city_name"`,
    });
    const rows = await this.prisma.client.$queryRaw<
      { source: unknown; candidate: unknown; sameSeller: boolean }[]
    >(Prisma.sql`
      SELECT ${listingPayload("source")} AS "source", ${listingPayload("candidate")} AS "candidate",
        source."seller_user_id" = candidate."seller_user_id" AS "sameSeller"
      FROM "goods_listings" AS source
      JOIN "goods_listings" AS candidate ON ${duplicatePair}
      WHERE ${permission}
        AND NOT EXISTS (
          SELECT 1 FROM "goods_duplicate_decisions" AS decision
          WHERE decision."source_id" = source."id" AND decision."candidate_id" = candidate."id"
            AND decision."source_updated_at" = source."updated_at"
            AND decision."candidate_updated_at" = candidate."updated_at"
            AND decision."source_revision" = source."duplicate_match_revision"
            AND decision."candidate_revision" = candidate."duplicate_match_revision"
        )
      ORDER BY source."created_at" ASC, source."id" ASC, candidate."id" ASC
      LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
    `);
    return adminGoodsDuplicateListResponseSchema.parse({
      items: rows.slice(0, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    });
  }

  async resolve(principal: AuthPrincipal, input: AdminGoodsDuplicateDecision) {
    const parsed = adminGoodsDuplicateDecisionSchema.parse(input);
    const admin = requireAdminPrincipal(principal);
    const permission = adminPermissionPredicate(admin, "LISTING_MODERATION", {
      countryCode: Prisma.sql`source."country_code"`,
      stateCode: Prisma.sql`source."state_code"`,
      cityName: Prisma.sql`source."city_name"`,
    });
    const id = randomUUID();
    return this.prisma.client.$transaction(async (transaction) => {
      await transaction.$queryRaw`
        SELECT "id" FROM "goods_listings"
        WHERE "id" IN (${parsed.sourceId}::uuid, ${parsed.candidateId}::uuid)
        ORDER BY "id" FOR UPDATE
      `;
      const inserted = await transaction.$queryRaw<{ id: string }[]>(Prisma.sql`
        INSERT INTO "goods_duplicate_decisions"
          ("id", "source_id", "candidate_id", "source_updated_at", "candidate_updated_at", "source_revision", "candidate_revision",
            "outcome", "reason", "reviewed_by")
        SELECT ${id}::uuid, source."id", candidate."id", source."updated_at", candidate."updated_at",
          source."duplicate_match_revision", candidate."duplicate_match_revision",
          ${parsed.outcome}, ${parsed.reason}, ${admin.userId}::uuid
        FROM "goods_listings" AS source
        JOIN "goods_listings" AS candidate ON ${duplicatePair}
        WHERE source."id" = ${parsed.sourceId}::uuid AND candidate."id" = ${parsed.candidateId}::uuid
          AND source."updated_at" = ${parsed.sourceUpdatedAt}::timestamptz
          AND candidate."updated_at" = ${parsed.candidateUpdatedAt}::timestamptz
          AND source."duplicate_match_revision" = ${parsed.sourceRevision}
          AND candidate."duplicate_match_revision" = ${parsed.candidateRevision}
          AND ${permission}
        ON CONFLICT ("source_id", "candidate_id", "source_updated_at", "candidate_updated_at", "source_revision", "candidate_revision") DO NOTHING
        RETURNING "id"
      `);
      if (!inserted[0]) {
        throw new ApplicationError("CONFLICT", "The duplicate pair is unavailable or has changed; refresh the queue");
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "ADMIN_GOODS_DUPLICATE_REVIEWED",
          entityType: "GOODS_DUPLICATE_DECISION",
          entityId: id,
          metadata: {
            sourceId: parsed.sourceId,
            candidateId: parsed.candidateId,
            outcome: parsed.outcome,
            reason: parsed.reason,
          },
        },
      });
      return { id };
    });
  }
}
