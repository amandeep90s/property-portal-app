import { Injectable } from "@nestjs/common";

import type {
  CreateReviewInput,
  PublicListingReviewListResponse,
  PublicReviewQuery,
  PublicServiceReviewListResponse,
  ReviewCreateResponse,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import { publicListingWhere } from "@/listings/repositories/prisma-listing-publication.repository.js";

type Transaction = Prisma.TransactionClient;

type ReviewTargetRow = {
  reviewedUserId: string;
  contextId: string;
};

@Injectable()
export class PrismaReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(reviewerUserId: string, input: CreateReviewInput): Promise<ReviewCreateResponse> {
    try {
      return await this.prisma.client.$transaction(async (transaction) => {
        const target = await this.findEligibleTarget(transaction, reviewerUserId, input);
        if (!target) {
          throw new ApplicationError("FORBIDDEN", "A matching recorded enquiry is required to review this target");
        }
        const contextId = target.contextId;

        const review = await transaction.review.create({
          data: {
            reviewerUserId,
            reviewedUserId: target.reviewedUserId,
            contextType: input.contextType,
            contextId,
            listingId: input.contextType === "LISTING" ? input.contextId : null,
            serviceId: input.contextType === "SERVICE" ? input.contextId : null,
            rating: input.rating,
            review: input.review ?? null,
            status: "PENDING",
          },
          select: {
            id: true,
            contextType: true,
            contextId: true,
            createdAt: true,
          },
        });
        await transaction.auditLog.create({
          data: {
            actorUserId: reviewerUserId,
            action: "REVIEW_CREATED",
            entityType: "REVIEW",
            entityId: review.id,
            metadata: {
              contextType: input.contextType,
              contextId,
              rating: input.rating,
            },
          },
        });

        return {
          ...review,
          contextId,
          status: "PENDING",
          createdAt: review.createdAt.toISOString(),
        };
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApplicationError("CONFLICT", "You have already reviewed this target");
      }
      throw error;
    }
  }

  async listApprovedForUsername(username: string, query: PublicReviewQuery) {
    return this.prisma.client.$transaction(
      async (transaction) => {
        const profile = await transaction.userProfile.findUnique({
          where: { username: username.toLowerCase() },
          select: { userId: true },
        });
        if (!profile) throw new ApplicationError("NOT_FOUND", "Profile not found");

        const where = { reviewedUserId: profile.userId, status: "APPROVED" as const };
        const [rows, aggregate] = await Promise.all([
          transaction.review.findMany({
            where,
            select: {
              id: true,
              reviewer: {
                select: {
                  profile: {
                    select: { username: true, fullName: true },
                  },
                },
              },
              contextType: true,
              contextId: true,
              listingId: true,
              serviceId: true,
              rating: true,
              review: true,
              createdAt: true,
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: query.pageSize + 1,
            skip: (query.page - 1) * query.pageSize,
          }),
          transaction.review.aggregate({
            where,
            _avg: { rating: true },
            _count: { _all: true },
          }),
        ]);
        return {
          items: rows.slice(0, query.pageSize).map((row) => ({
            ...row,
            reviewer: row.reviewer.profile,
            createdAt: row.createdAt.toISOString(),
          })),
          page: query.page,
          pageSize: query.pageSize,
          hasMore: rows.length > query.pageSize,
          totalApproved: aggregate._count._all,
          averageRating: aggregate._avg.rating === null ? null : Math.round(aggregate._avg.rating * 10) / 10,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async listApprovedForListing(listingId: string, query: PublicReviewQuery): Promise<PublicListingReviewListResponse> {
    return this.prisma.client.$transaction(
      async (transaction) => {
        const now = new Date();
        const listing = await transaction.listing.findFirst({
          where: { id: listingId, ...publicListingWhere(now) },
          select: { id: true },
        });
        if (!listing) throw new ApplicationError("NOT_FOUND", "Public listing not found");

        const where = { listingId, contextType: "LISTING" as const, status: "APPROVED" as const };
        const [rows, aggregate] = await Promise.all([
          transaction.review.findMany({
            where,
            select: {
              id: true,
              reviewer: {
                select: {
                  profile: {
                    select: { username: true, fullName: true },
                  },
                },
              },
              rating: true,
              review: true,
              createdAt: true,
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: query.pageSize + 1,
            skip: (query.page - 1) * query.pageSize,
          }),
          transaction.review.aggregate({
            where,
            _avg: { rating: true },
            _count: { _all: true },
          }),
        ]);
        return {
          items: rows.slice(0, query.pageSize).map((row) => ({
            ...row,
            reviewer: row.reviewer.profile,
            createdAt: row.createdAt.toISOString(),
          })),
          page: query.page,
          pageSize: query.pageSize,
          hasMore: rows.length > query.pageSize,
          totalApproved: aggregate._count._all,
          averageRating: aggregate._avg.rating === null ? null : Math.round(aggregate._avg.rating * 10) / 10,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  async listApprovedForService(serviceId: string, query: PublicReviewQuery): Promise<PublicServiceReviewListResponse> {
    return this.prisma.client.$transaction(
      async (transaction) => {
        const service = await transaction.service.findFirst({
          where: { id: serviceId, status: "PUBLISHED", deletedAt: null },
          select: { id: true },
        });
        if (!service) throw new ApplicationError("NOT_FOUND", "Public service not found");

        const where = { serviceId, contextType: "SERVICE" as const, status: "APPROVED" as const };
        const [rows, aggregate] = await Promise.all([
          transaction.review.findMany({
            where,
            select: {
              id: true,
              reviewer: {
                select: {
                  profile: {
                    select: { username: true, fullName: true },
                  },
                },
              },
              rating: true,
              review: true,
              createdAt: true,
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: query.pageSize + 1,
            skip: (query.page - 1) * query.pageSize,
          }),
          transaction.review.aggregate({
            where,
            _avg: { rating: true },
            _count: { _all: true },
          }),
        ]);
        return {
          items: rows.slice(0, query.pageSize).map((row) => ({
            ...row,
            reviewer: row.reviewer.profile,
            createdAt: row.createdAt.toISOString(),
          })),
          page: query.page,
          pageSize: query.pageSize,
          hasMore: rows.length > query.pageSize,
          totalApproved: aggregate._count._all,
          averageRating: aggregate._avg.rating === null ? null : Math.round(aggregate._avg.rating * 10) / 10,
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }

  private async findEligibleTarget(
    transaction: Transaction,
    reviewerUserId: string,
    input: CreateReviewInput,
  ): Promise<ReviewTargetRow | undefined> {
    let rows: ReviewTargetRow[];
    if (input.contextType === "USER") {
      rows = await transaction.$queryRaw<ReviewTargetRow[]>`
        SELECT target."id" AS "reviewedUserId",
          target."id" AS "contextId"
        FROM "users" target
        JOIN "user_profiles" target_profile ON target_profile."user_id" = target."id"
        WHERE target_profile."username" = ${input.targetUsername.toLowerCase()}
          AND target."id" <> ${reviewerUserId}::uuid
          AND target."deleted_at" IS NULL
          AND (
            EXISTS (
              SELECT 1 FROM "enquiries" enquiry
              WHERE enquiry."customer_user_id" = ${reviewerUserId}::uuid
                AND enquiry."seller_user_id" = target."id"
            )
            OR EXISTS (
              SELECT 1 FROM "service_enquiries" enquiry
              WHERE enquiry."customer_user_id" = ${reviewerUserId}::uuid
                AND enquiry."provider_user_id" = target."id"
                AND enquiry."consent" = true
            )
          )
        FOR SHARE OF target
      `;
    } else if (input.contextType === "LISTING") {
      rows = await transaction.$queryRaw<ReviewTargetRow[]>`
        SELECT listing."seller_user_id" AS "reviewedUserId",
          listing."id" AS "contextId"
        FROM "listings" listing
        WHERE listing."id" = ${input.contextId}::uuid
          AND listing."seller_user_id" <> ${reviewerUserId}::uuid
          AND EXISTS (
            SELECT 1 FROM "enquiries" enquiry
            WHERE enquiry."listing_id" = listing."id"
              AND enquiry."seller_user_id" = listing."seller_user_id"
              AND enquiry."customer_user_id" = ${reviewerUserId}::uuid
          )
        FOR SHARE OF listing
      `;
    } else {
      rows = await transaction.$queryRaw<ReviewTargetRow[]>`
        SELECT service."provider_user_id" AS "reviewedUserId",
          service."id" AS "contextId"
        FROM "services" service
        WHERE service."id" = ${input.contextId}::uuid
          AND service."provider_user_id" <> ${reviewerUserId}::uuid
          AND EXISTS (
            SELECT 1 FROM "service_enquiries" enquiry
            WHERE enquiry."service_id" = service."id"
              AND enquiry."provider_user_id" = service."provider_user_id"
              AND enquiry."customer_user_id" = ${reviewerUserId}::uuid
              AND enquiry."consent" = true
          )
        FOR SHARE OF service
      `;
    }
    return rows[0];
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
