import { Injectable } from "@nestjs/common";

import {
  type AdminGoodsDecision,
  adminGoodsDecisionSchema,
  type AdminGoodsQuery,
  type GoodsPublicListQuery,
  goodsPublicListResponseSchema,
  type GoodsPublicResponse,
  goodsPublicResponseSchema,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { GoodsImagesService } from "@/goods/goods-images.service.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type GoodsRow = {
  id: string;
  title: string;
  description: string;
  condition: string;
  categoryDetails: unknown;
  offer: unknown;
  countryCode: string;
  countryName: string;
  stateCode: string;
  stateName: string;
  cityName: string;
  localityId: string | null;
  availability: string | null;
  username: string;
  fullName: string;
  role: "OWNER" | "DEALER";
  status?: "PENDING_REVIEW" | "UNDER_REVIEW";
  createdAt: Date;
  updatedAt: Date;
};

const goodsPublicColumns = Prisma.sql`
  listing."id", listing."title", listing."description", listing."condition",
  listing."category_details" AS "categoryDetails", listing."offer",
  listing."country_code" AS "countryCode", listing."country_name" AS "countryName",
  listing."state_code" AS "stateCode", listing."state_name" AS "stateName",
  listing."city_name" AS "cityName", listing."locality_id" AS "localityId",
  listing."availability",
  profile."username", profile."full_name" AS "fullName",
  CASE WHEN EXISTS (
    SELECT 1 FROM "user_roles" AS role
    WHERE role."user_id" = listing."seller_user_id" AND role."role" = 'DEALER'
  ) THEN 'DEALER' ELSE 'OWNER' END AS "role",
  listing."created_at" AS "createdAt", listing."updated_at" AS "updatedAt"
`;

const goodsJoins = Prisma.sql`
  JOIN "users" AS seller ON seller."id" = listing."seller_user_id"
  JOIN "user_profiles" AS profile ON profile."user_id" = seller."id"
`;

export const eligibleGoodsSeller = Prisma.sql`
  seller."status" = 'ACTIVE'
  AND seller."deleted_at" IS NULL
  AND seller."email_verified_at" IS NOT NULL
  AND seller."phone_verified_at" IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM "user_roles" AS seller_role
    WHERE seller_role."user_id" = seller."id" AND seller_role."role" IN ('OWNER', 'DEALER')
  )
  AND NOT EXISTS (
    SELECT 1 FROM "user_roles" AS admin_role
    WHERE admin_role."user_id" = seller."id" AND admin_role."role" = 'ADMIN'
  )
`;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function toPublic(row: GoodsRow): GoodsPublicResponse {
  return goodsPublicResponseSchema.parse({
    id: row.id,
    title: row.title,
    description: row.description,
    condition: row.condition,
    categoryDetails: row.categoryDetails,
    offer: row.offer,
    countryCode: row.countryCode,
    countryName: row.countryName,
    stateCode: row.stateCode,
    stateName: row.stateName,
    cityName: row.cityName,
    localityId: row.localityId,
    availability: row.availability,
    seller: { username: row.username, fullName: row.fullName, role: row.role },
    coverImage: null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

@Injectable()
export class GoodsDiscoveryRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: GoodsImagesService,
  ) {}

  async listPublic(query: GoodsPublicListQuery) {
    const keywordPattern = query.q ? `%${escapeLikePattern(query.q)}%` : null;
    const keywordFilter = keywordPattern
      ? Prisma.sql`AND (
          listing."title" ILIKE ${keywordPattern}
          OR listing."description" ILIKE ${keywordPattern}
        )`
      : Prisma.empty;
    const categoryFilter = query.category
      ? Prisma.sql`AND listing."category_details"->>'category' = ${query.category}`
      : Prisma.empty;
    const offerFilter = query.offerType ? Prisma.sql`AND listing."offer"->>'type' = ${query.offerType}` : Prisma.empty;
    const rentalPeriodFilter = query.rentalPeriod
      ? Prisma.sql`AND listing."offer"->>'type' = 'RENT' AND listing."offer"->>'period' = ${query.rentalPeriod}`
      : Prisma.empty;
    const conditionFilter = query.condition
      ? Prisma.sql`AND LOWER(listing."condition") = LOWER(${query.condition})`
      : Prisma.empty;
    const stateFilter = query.stateCode ? Prisma.sql`AND listing."state_code" = ${query.stateCode}` : Prisma.empty;
    const cityFilter = query.cityName ? Prisma.sql`AND listing."city_name" = ${query.cityName}` : Prisma.empty;
    const minFilter = query.minPriceInr
      ? Prisma.sql`AND COALESCE(
          (listing."offer"->>'askingPriceInr')::numeric,
          (listing."offer"->>'priceInr')::numeric
        ) >= ${query.minPriceInr}::numeric`
      : Prisma.empty;
    const maxFilter = query.maxPriceInr
      ? Prisma.sql`AND COALESCE(
          (listing."offer"->>'askingPriceInr')::numeric,
          (listing."offer"->>'priceInr')::numeric
        ) <= ${query.maxPriceInr}::numeric`
      : Prisma.empty;
    const makeOrBrandFilter = query.makeOrBrand
      ? Prisma.sql`AND LOWER(
          CASE WHEN listing."category_details"->>'category' IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
            THEN listing."category_details"->'attributes'->>'make'
            ELSE listing."category_details"->'attributes'->>'brand' END
        ) = LOWER(${query.makeOrBrand})`
      : Prisma.empty;
    const modelFilter = query.model
      ? Prisma.sql`AND listing."category_details"->>'category' IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
          AND LOWER(listing."category_details"->'attributes'->>'model') = LOWER(${query.model})`
      : Prisma.empty;
    const powerTypeFilter = query.powerType
      ? Prisma.sql`AND listing."category_details"->>'category' IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
          AND LOWER(listing."category_details"->'attributes'->>'powerType') = LOWER(${query.powerType})`
      : Prisma.empty;
    const vehicleYear = Prisma.sql`CASE
      WHEN listing."category_details"->>'category' IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
        AND jsonb_typeof(listing."category_details"->'attributes'->'year') = 'number'
      THEN (listing."category_details"->'attributes'->>'year')::numeric
      ELSE NULL END`;
    const minYearFilter =
      query.minYear !== undefined ? Prisma.sql`AND (${vehicleYear}) >= ${query.minYear}` : Prisma.empty;
    const maxYearFilter =
      query.maxYear !== undefined ? Prisma.sql`AND (${vehicleYear}) <= ${query.maxYear}` : Prisma.empty;
    const maxMileageFilter =
      query.maxMileageKm !== undefined
        ? Prisma.sql`AND CASE
            WHEN listing."category_details"->>'category' IN ('CARS', 'MOTORCYCLES_SCOOTERS', 'TRACTORS')
              AND jsonb_typeof(listing."category_details"->'attributes'->'mileageKm') = 'number'
            THEN (listing."category_details"->'attributes'->>'mileageKm')::numeric <= ${query.maxMileageKm}
            ELSE false END`
        : Prisma.empty;
    const order =
      query.sort === "PRICE_ASC"
        ? Prisma.sql`COALESCE((listing."offer"->>'askingPriceInr')::numeric, (listing."offer"->>'priceInr')::numeric) ASC`
        : query.sort === "PRICE_DESC"
          ? Prisma.sql`COALESCE((listing."offer"->>'askingPriceInr')::numeric, (listing."offer"->>'priceInr')::numeric) DESC`
          : Prisma.sql`listing."created_at" DESC`;

    const where = Prisma.sql`listing."status" = 'PUBLISHED'
      AND listing."deleted_at" IS NULL
      AND listing."expires_at" > statement_timestamp()
      AND ${eligibleGoodsSeller}
      ${keywordFilter} ${categoryFilter} ${offerFilter} ${rentalPeriodFilter} ${conditionFilter}
      ${stateFilter} ${cityFilter} ${minFilter} ${maxFilter}
      ${makeOrBrandFilter} ${modelFilter} ${powerTypeFilter}
      ${minYearFilter} ${maxYearFilter} ${maxMileageFilter}`;
    const [rows, countRows] = await Promise.all([
      this.prisma.client.$queryRaw<GoodsRow[]>(
        Prisma.sql`
        SELECT ${goodsPublicColumns}
        FROM "goods_listings" AS listing
        ${goodsJoins}
        WHERE ${where}
        ORDER BY ${order}, listing."id" DESC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `,
      ),
      this.prisma.client.$queryRaw<{ total: bigint }[]>(Prisma.sql`
        SELECT COUNT(*) AS "total" FROM "goods_listings" AS listing
        ${goodsJoins} WHERE ${where}
      `),
    ]);
    const items = await this.withCovers(rows.slice(0, query.pageSize).map(toPublic));
    return goodsPublicListResponseSchema.parse({
      items,
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
      total: Number(countRows[0]?.total ?? 0n),
    });
  }

  async getPublic(id: string): Promise<GoodsPublicResponse> {
    const rows = await this.prisma.client.$queryRaw<GoodsRow[]>(Prisma.sql`
      SELECT ${goodsPublicColumns}
      FROM "goods_listings" AS listing
      ${goodsJoins}
      WHERE listing."id" = ${id}::uuid
        AND listing."status" = 'PUBLISHED'
        AND listing."deleted_at" IS NULL
        AND listing."expires_at" > statement_timestamp()
        AND ${eligibleGoodsSeller}
      LIMIT 1
    `);
    if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods listing not found");
    return (await this.withCovers([toPublic(rows[0])]))[0]!;
  }

  async listForModeration(principal: AuthPrincipal, query: AdminGoodsQuery) {
    const admin = requireAdminPrincipal(principal);
    const city = {
      countryCode: Prisma.sql`listing."country_code"`,
      stateCode: Prisma.sql`listing."state_code"`,
      cityName: Prisma.sql`listing."city_name"`,
    };
    const permission = adminPermissionPredicate(admin, "LISTING_MODERATION", city);
    const rows = await this.prisma.client.$queryRaw<(GoodsRow & { status: "PENDING_REVIEW" | "UNDER_REVIEW" })[]>(
      Prisma.sql`
        SELECT ${goodsPublicColumns}, listing."status"::text AS "status"
        FROM "goods_listings" AS listing
        ${goodsJoins}
        WHERE listing."deleted_at" IS NULL
          AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
          AND ${permission}
        ORDER BY listing."created_at" ASC, listing."id" ASC
        LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
      `,
    );
    const items = rows.slice(0, query.pageSize).map((row) => ({
      ...toPublic(row),
      status: row.status,
    }));
    const covers = await this.images.publicCovers(items.map((item) => item.id));
    return {
      items: items.map((item) => ({ ...item, coverImage: covers.get(item.id) ?? null })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  private async withCovers(items: GoodsPublicResponse[]): Promise<GoodsPublicResponse[]> {
    const covers = await this.images.publicCovers(items.map((item) => item.id));
    return items.map((item) => ({ ...item, coverImage: covers.get(item.id) ?? null }));
  }

  async decide(principal: AuthPrincipal, id: string, decision: AdminGoodsDecision) {
    const parsed = adminGoodsDecisionSchema.parse(decision);
    const admin = requireAdminPrincipal(principal);
    return this.prisma.client.$transaction(async (transaction) => {
      const city = {
        countryCode: Prisma.sql`listing."country_code"`,
        stateCode: Prisma.sql`listing."state_code"`,
        cityName: Prisma.sql`listing."city_name"`,
      };
      const permission = adminPermissionPredicate(admin, "LISTING_MODERATION", city);
      const sellers = await transaction.$queryRaw<{ sellerUserId: string }[]>(Prisma.sql`
        SELECT listing."seller_user_id" AS "sellerUserId"
        FROM "goods_listings" AS listing
        WHERE listing."id" = ${id}::uuid AND listing."deleted_at" IS NULL
          AND ${permission}
      `);
      if (!sellers[0]) throw new ApplicationError("NOT_FOUND", "Goods listing not found or not available for review");
      const sellerId = sellers[0].sellerUserId;
      const sellerRows = await transaction.$queryRaw<
        {
          status: string;
          deletedAt: Date | null;
          emailVerifiedAt: Date | null;
          phoneVerifiedAt: Date | null;
          hasProfile: boolean;
        }[]
      >`
        SELECT seller."status", seller."deleted_at" AS "deletedAt",
          seller."email_verified_at" AS "emailVerifiedAt", seller."phone_verified_at" AS "phoneVerifiedAt",
          EXISTS (SELECT 1 FROM "user_profiles" WHERE "user_id" = seller."id") AS "hasProfile"
        FROM "users" AS seller WHERE seller."id" = ${sellerId}::uuid FOR UPDATE
      `;
      const roles = await transaction.$queryRaw<{ role: string }[]>`
        SELECT "role" FROM "user_roles" WHERE "user_id" = ${sellerId}::uuid FOR SHARE
      `;
      const seller = sellerRows[0];
      if (
        parsed.status === "PUBLISHED" &&
        (!seller ||
          seller.status !== "ACTIVE" ||
          seller.deletedAt !== null ||
          !seller.emailVerifiedAt ||
          !seller.phoneVerifiedAt ||
          !seller.hasProfile ||
          roles.some(({ role }) => role === "ADMIN") ||
          !roles.some(({ role }) => role === "OWNER" || role === "DEALER"))
      ) {
        throw new ApplicationError("CONFLICT", "The seller is no longer eligible to publish goods");
      }
      const rows = await transaction.$queryRaw<{ id: string; status: string; updatedAt: Date }[]>(
        Prisma.sql`
          UPDATE "goods_listings" AS listing
          SET "status" = ${parsed.status}::goods_listing_status,
            "moderation_reason" = ${parsed.status === "REJECTED" ? parsed.reason : null},
            "expires_at" = CASE WHEN ${parsed.status} = 'PUBLISHED'
              THEN statement_timestamp() + INTERVAL '90 days' ELSE NULL END,
            "updated_at" = statement_timestamp()
          WHERE listing."id" = ${id}::uuid
            AND listing."seller_user_id" = ${sellerId}::uuid
            AND listing."deleted_at" IS NULL
            AND listing."status" IN ('PENDING_REVIEW', 'UNDER_REVIEW')
            AND ${permission}
          RETURNING listing."id", listing."status"::text AS "status",
            listing."updated_at" AS "updatedAt"
        `,
      );
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods listing not found or not available for review");
      await transaction.auditLog.create({
        data: {
          actorUserId: admin.userId,
          action: "ADMIN_GOODS_LISTING_DECISION",
          entityType: "GOODS_LISTING",
          entityId: id,
          metadata: { status: parsed.status, reason: parsed.status === "REJECTED" ? parsed.reason : null },
        },
      });
      return {
        id: rows[0].id,
        status: rows[0].status as "PUBLISHED" | "REJECTED",
        updatedAt: rows[0].updatedAt.toISOString(),
      };
    });
  }
}
