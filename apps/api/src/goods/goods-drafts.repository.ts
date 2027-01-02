import { Injectable } from "@nestjs/common";

import {
  goodsCategoryDetailsSchema,
  type GoodsDraftInput,
  goodsDraftInputSchema,
  type GoodsDraftPatch,
  type GoodsDraftResponse,
  goodsOfferSchema,
  sellerGoodsReviewListResponseSchema,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { resolveCatalogLocation } from "@/common/catalog-location.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { lockSellerCapability } from "@/common/lock-seller-capability.js";
import { GoodsImagesService } from "@/goods/goods-images.service.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type Transaction = Prisma.TransactionClient;

const draftSelect = {
  id: true,
  title: true,
  description: true,
  condition: true,
  categoryDetails: true,
  offer: true,
  countryCode: true,
  countryName: true,
  stateCode: true,
  stateName: true,
  cityName: true,
  localityId: true,
  availability: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

type DraftRow = Prisma.GoodsListingGetPayload<{ select: typeof draftSelect }>;

function toResponse(row: DraftRow): GoodsDraftResponse {
  if (row.status !== "DRAFT") throw new Error("Expected a goods listing draft");
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    condition: row.condition,
    status: "DRAFT",
    categoryDetails: goodsCategoryDetailsSchema.parse(row.categoryDetails),
    offer: goodsOfferSchema.parse(row.offer),
    countryCode: row.countryCode,
    countryName: row.countryName,
    stateCode: row.stateCode,
    stateName: row.stateName,
    cityName: row.cityName,
    localityId: row.localityId,
    availability: row.availability,
    coverImage: null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toInput(row: DraftRow): GoodsDraftInput {
  const draft = toResponse(row);
  return {
    title: draft.title,
    description: draft.description,
    condition: draft.condition,
    categoryDetails: draft.categoryDetails,
    offer: draft.offer,
    countryCode: draft.countryCode,
    stateCode: draft.stateCode,
    cityName: draft.cityName,
    localityId: draft.localityId,
    availability: draft.availability,
  };
}

async function validateLocation(transaction: Transaction, input: GoodsDraftInput) {
  const location = resolveCatalogLocation(input.countryCode, input.stateCode, input.cityName);
  if (!location) throw new ApplicationError("INVALID_INPUT", "Select a valid country, state and city");
  if (input.localityId) {
    const localities = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "localities"
      WHERE "id" = ${input.localityId}::uuid AND "is_active" = true
        AND "country_code" = ${location.countryCode}
        AND "state_code" = ${location.stateCode} AND "city_name" = ${location.cityName}
      FOR SHARE
    `;
    if (!localities[0]) {
      throw new ApplicationError("INVALID_INPUT", "Locality is inactive or does not match the selected city");
    }
  }
  return location;
}

function draftData(input: GoodsDraftInput, location: NonNullable<ReturnType<typeof resolveCatalogLocation>>) {
  return {
    title: input.title,
    description: input.description,
    condition: input.condition,
    categoryDetails: input.categoryDetails,
    offer: input.offer,
    ...location,
    localityId: input.localityId ?? null,
    availability: input.availability ?? null,
  } satisfies Prisma.GoodsListingUncheckedUpdateInput;
}

async function lockDraft(transaction: Transaction, userId: string, id: string): Promise<void> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "goods_listings" WHERE "id" = ${id}::uuid
      AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT'
      AND "deleted_at" IS NULL FOR UPDATE
  `;
  if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
}

@Injectable()
export class GoodsDraftsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly images: GoodsImagesService,
  ) {}

  async submit(userId: string, id: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const seller = await transaction.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "users"
        WHERE "id" = ${userId}::uuid AND "phone_verified_at" IS NOT NULL
        FOR UPDATE
      `;
      if (!seller[0]) {
        throw new ApplicationError("INVALID_INPUT", "A verified phone number is required to submit a goods listing");
      }
      await lockDraft(transaction, userId, id);
      const current = await transaction.goodsListing.findUniqueOrThrow({
        where: { id },
        select: draftSelect,
      });
      if (current.description.trim().length < 20) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "A goods listing description of at least 20 characters is required",
        );
      }
      const row = await transaction.goodsListing.update({
        where: { id },
        data: { status: "PENDING_REVIEW", moderationReason: null, duplicateMatchRevision: { increment: 1 } },
        select: { id: true, status: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_DRAFT_SUBMITTED",
          entityType: "GOODS_LISTING",
          entityId: id,
        },
      });
      return {
        id: row.id,
        status: "PENDING_REVIEW" as const,
        submittedAt: row.updatedAt.toISOString(),
      };
    });
  }

  async create(userId: string, input: GoodsDraftInput): Promise<GoodsDraftResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const location = await validateLocation(transaction, input);
      const row = await transaction.goodsListing.create({
        data: { ...draftData(input, location), sellerUserId: userId },
        select: draftSelect,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_DRAFT_CREATED",
          entityType: "GOODS_LISTING",
          entityId: row.id,
        },
      });
      return toResponse(row);
    });
  }

  async list(userId: string, query: { page: number; pageSize: number; q?: string; sort: string }) {
    const { page, pageSize, q, sort } = query;
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const where = {
        sellerUserId: userId,
        status: "DRAFT" as const,
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { description: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      };
      const total = await transaction.goodsListing.count({ where });
      const rows = await transaction.goodsListing.findMany({
        where,
        select: draftSelect,
        orderBy:
          sort === "UPDATED_ASC"
            ? [{ updatedAt: "asc" }, { id: "asc" }]
            : sort === "TITLE_ASC"
              ? [{ title: "asc" }, { id: "asc" }]
              : sort === "TITLE_DESC"
                ? [{ title: "desc" }, { id: "desc" }]
                : [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
      });
      const items = rows.slice(0, pageSize).map(toResponse);
      const covers = await this.images.publicCovers(items.map((item) => item.id));
      return {
        items: items.map((item) => ({ ...item, coverImage: covers.get(item.id) ?? null })),
        page,
        pageSize,
        hasMore: rows.length > pageSize,
        total,
      };
    });
  }

  async listReviews(userId: string, query: { page: number; pageSize: number; q?: string; sort: string }) {
    const { page, pageSize, q, sort } = query;
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const where: Prisma.GoodsListingWhereInput = {
        sellerUserId: userId,
        deletedAt: null,
        status: { in: ["PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "REJECTED"] },
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" as const } },
                { description: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      };
      const total = await transaction.goodsListing.count({ where });
      const rows = await transaction.goodsListing.findMany({
        where,
        select: {
          id: true,
          title: true,
          categoryDetails: true,
          offer: true,
          cityName: true,
          stateName: true,
          status: true,
          moderationReason: true,
          updatedAt: true,
        },
        orderBy:
          sort === "UPDATED_ASC"
            ? [{ updatedAt: "asc" }, { id: "asc" }]
            : sort === "TITLE_ASC"
              ? [{ title: "asc" }, { id: "asc" }]
              : sort === "TITLE_DESC"
                ? [{ title: "desc" }, { id: "desc" }]
                : [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
      });
      const items = rows.slice(0, pageSize).map((row) => {
        return {
          id: row.id,
          title: row.title,
          categoryDetails: goodsCategoryDetailsSchema.parse(row.categoryDetails),
          offer: goodsOfferSchema.parse(row.offer),
          cityName: row.cityName,
          stateName: row.stateName,
          status: row.status,
          moderationReason: row.status === "REJECTED" ? row.moderationReason : null,
          updatedAt: row.updatedAt.toISOString(),
          coverImage: null,
        };
      });
      const covers = await this.images.publicCovers(items.map((item) => item.id));
      return sellerGoodsReviewListResponseSchema.parse({
        items: items.map((item) => ({ ...item, coverImage: covers.get(item.id) ?? null })),
        page,
        pageSize,
        hasMore: rows.length > pageSize,
        total,
      });
    });
  }

  async returnRejectedToDraft(userId: string, id: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const rows = await transaction.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "goods_listings"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${userId}::uuid
          AND "status" = 'REJECTED' AND "deleted_at" IS NULL FOR UPDATE
      `;
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Rejected goods listing not found");
      const updated = await transaction.goodsListing.update({
        where: { id },
        data: { status: "DRAFT" },
        select: { id: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_REJECTED_RETURNED_TO_DRAFT",
          entityType: "GOODS_LISTING",
          entityId: id,
        },
      });
      return { id: updated.id, status: "DRAFT" as const, updatedAt: updated.updatedAt.toISOString() };
    });
  }

  async find(userId: string, id: string): Promise<GoodsDraftResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      const row = await transaction.goodsListing.findFirst({
        where: { id, sellerUserId: userId, status: "DRAFT", deletedAt: null },
        select: draftSelect,
      });
      if (!row) throw new ApplicationError("NOT_FOUND", "Goods draft not found");
      return toResponse(row);
    });
  }

  async update(userId: string, id: string, patch: GoodsDraftPatch): Promise<GoodsDraftResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      await lockDraft(transaction, userId, id);
      const current = await transaction.goodsListing.findUniqueOrThrow({
        where: { id },
        select: draftSelect,
      });
      const parsed = goodsDraftInputSchema.safeParse({ ...toInput(current), ...patch });
      if (!parsed.success) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Validation failed",
          parsed.error.issues.map(({ path, message }) => ({
            path: path.map(String).join("."),
            message,
          })),
        );
      }
      const location = await validateLocation(transaction, parsed.data);
      const row = await transaction.goodsListing.update({
        where: { id },
        data: draftData(parsed.data, location),
        select: draftSelect,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_DRAFT_UPDATED",
          entityType: "GOODS_LISTING",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort() },
        },
      });
      return toResponse(row);
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await lockSellerCapability(transaction, userId);
      await lockDraft(transaction, userId, id);
      await transaction.goodsListing.update({ where: { id }, data: { deletedAt: new Date() } });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "GOODS_DRAFT_DELETED",
          entityType: "GOODS_LISTING",
          entityId: id,
        },
      });
    });
  }
}
