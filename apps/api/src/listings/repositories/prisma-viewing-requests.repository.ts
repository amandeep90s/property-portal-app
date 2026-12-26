import { Injectable } from "@nestjs/common";

import type {
  ViewingRequestCreateInput,
  ViewingRequestCustomerStatusInput,
  ViewingRequestListQuery,
  ViewingRequestStatusInput,
} from "@repo/contracts";
import { appendOutboxEvent, Prisma, VIEWING_REQUEST_NOTIFICATION_REQUESTED_EVENT } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type Transaction = Prisma.TransactionClient;

type ViewingRequestNotificationStatus = "REQUESTED" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";

const MAX_VIEWING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class PrismaViewingRequestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerUserId: string, listingId: string, input: ViewingRequestCreateInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      const listings = await transaction.$queryRaw<{ id: string; sellerUserId: string }[]>`
        SELECT listing."id", listing."seller_user_id" AS "sellerUserId"
        FROM "listings" AS listing
        JOIN "users" AS seller ON seller."id" = listing."seller_user_id"
        WHERE listing."id" = ${listingId}::uuid
          AND listing."status" = 'PUBLISHED'
          AND listing."deleted_at" IS NULL
          AND (listing."expires_at" IS NULL OR listing."expires_at" > statement_timestamp())
          AND seller."status" = 'ACTIVE'
          AND seller."deleted_at" IS NULL
        FOR SHARE OF listing, seller
      `;
      const listing = listings[0];
      if (!listing) {
        throw new ApplicationError("NOT_FOUND", "Listing not found or unavailable for viewing requests");
      }
      if (listing.sellerUserId === customerUserId) {
        throw new ApplicationError("FORBIDDEN", "You cannot request a viewing for your own listing");
      }

      const clocks = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
      const now = clocks[0]?.now;
      if (!now) throw new Error("Could not read database time");
      const requestedTimeWindows = normalizeTimeWindows(input.requestedTimeWindows, now);

      const viewingRequest = await transaction.viewingRequest.create({
        data: {
          listingId: listing.id,
          sellerUserId: listing.sellerUserId,
          customerUserId,
          requestedTimeWindows,
        },
        select: {
          id: true,
          listing: { select: { id: true, slug: true, title: true } },
          requestedTimeWindows: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: customerUserId,
          action: "VIEWING_REQUEST_CREATED",
          entityType: "VIEWING_REQUEST",
          entityId: viewingRequest.id,
          metadata: { listingId: listing.id, status: "REQUESTED" },
        },
      });
      await queueViewingRequestNotification(transaction, listing.sellerUserId, viewingRequest.id, "REQUESTED");

      return viewingRequest;
    });
  }

  async listForCustomer(customerUserId: string, query: ViewingRequestListQuery) {
    return this.list(customerUserId, query, "customer");
  }

  async listForSeller(sellerUserId: string, query: ViewingRequestListQuery) {
    return this.list(sellerUserId, query, "seller");
  }

  async updateStatus(sellerUserId: string, id: string, input: ViewingRequestStatusInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertSeller(transaction, sellerUserId);
      const rows = await transaction.$queryRaw<
        {
          id: string;
          status: string;
          customerUserId: string | null;
        }[]
      >`
        SELECT "id", "status", "customer_user_id" AS "customerUserId"
        FROM "viewing_requests"
        WHERE "id" = ${id}::uuid AND "seller_user_id" = ${sellerUserId}::uuid
        FOR UPDATE
      `;
      const viewingRequest = rows[0];
      if (!viewingRequest) {
        throw new ApplicationError("NOT_FOUND", "Viewing request not found");
      }
      if (viewingRequest.status !== "REQUESTED") {
        throw new ApplicationError("CONFLICT", "Only requested viewings can be confirmed or declined");
      }

      const updated = await transaction.viewingRequest.update({
        where: { id },
        data: { status: input.status },
        select: { id: true, status: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: sellerUserId,
          action: "VIEWING_REQUEST_STATUS_CHANGED",
          entityType: "VIEWING_REQUEST",
          entityId: id,
          metadata: { from: viewingRequest.status, to: input.status },
        },
      });
      if (viewingRequest.customerUserId) {
        await queueViewingRequestNotification(transaction, viewingRequest.customerUserId, id, input.status);
      }
      return updated;
    });
  }

  async updateCustomerStatus(customerUserId: string, id: string, input: ViewingRequestCustomerStatusInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; status: string; sellerUserId: string }[]>`
        SELECT "id", "status", "seller_user_id" AS "sellerUserId"
        FROM "viewing_requests"
        WHERE "id" = ${id}::uuid AND "customer_user_id" = ${customerUserId}::uuid
        FOR UPDATE
      `;
      const viewingRequest = rows[0];
      if (!viewingRequest) {
        throw new ApplicationError("NOT_FOUND", "Viewing request not found");
      }
      const canCancel = viewingRequest.status === "REQUESTED" || viewingRequest.status === "CONFIRMED";
      const canComplete = viewingRequest.status === "CONFIRMED";
      if ((input.status === "CANCELLED" && !canCancel) || (input.status === "COMPLETED" && !canComplete)) {
        throw new ApplicationError(
          "CONFLICT",
          input.status === "CANCELLED"
            ? "Only requested or confirmed viewings can be cancelled"
            : "Only confirmed viewings can be marked completed",
        );
      }

      const updated = await transaction.viewingRequest.update({
        where: { id },
        data: { status: input.status },
        select: { id: true, status: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: customerUserId,
          action: "CUSTOMER_VIEWING_REQUEST_STATUS_CHANGED",
          entityType: "VIEWING_REQUEST",
          entityId: id,
          metadata: { from: viewingRequest.status, to: input.status },
        },
      });
      await queueViewingRequestNotification(transaction, viewingRequest.sellerUserId, id, input.status);
      return updated;
    });
  }

  private async list(userId: string, query: ViewingRequestListQuery, audience: "customer" | "seller") {
    return this.prisma.client.$transaction(async (transaction) => {
      if (audience === "seller") await this.assertSeller(transaction, userId);

      const rows = await transaction.viewingRequest.findMany({
        where: {
          ...(audience === "seller" ? { sellerUserId: userId } : { customerUserId: userId }),
          ...(query.status ? { status: query.status } : {}),
        },
        select: {
          id: true,
          listing: { select: { id: true, slug: true, title: true } },
          requestedTimeWindows: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: audience === "seller" ? "SELLER_VIEWING_REQUESTS_VIEWED" : "CUSTOMER_VIEWING_REQUESTS_VIEWED",
          entityType: "VIEWING_REQUEST",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            viewingRequestIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  private async assertSeller(transaction: Transaction, userId: string): Promise<void> {
    const users = await transaction.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
      SELECT "status", "email_verified_at" AS "emailVerifiedAt"
      FROM "users" WHERE "id" = ${userId}::uuid FOR SHARE
    `;
    const user = users[0];
    if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
      throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
    }

    const roles = await transaction.$queryRaw<{ role: string }[]>`
      SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
    `;
    if (
      roles.some(({ role }) => role === "ADMIN") ||
      !roles.some(({ role }) => role === "OWNER" || role === "DEALER")
    ) {
      throw new ApplicationError("CAPABILITY_REQUIRED", "An active owner or dealer capability is required");
    }
  }
}

async function queueViewingRequestNotification(
  transaction: Transaction,
  userId: string,
  viewingRequestId: string,
  status: ViewingRequestNotificationStatus,
): Promise<void> {
  const notification = await transaction.notification.create({
    data: {
      userId,
      channel: "EMAIL",
      type: "VIEWING_REQUEST_STATUS_CHANGED",
      payload: { viewingRequestId, status },
    },
    select: { id: true },
  });
  await appendOutboxEvent(transaction, {
    aggregateType: "VIEWING_REQUEST",
    aggregateId: viewingRequestId,
    eventType: VIEWING_REQUEST_NOTIFICATION_REQUESTED_EVENT,
    payload: { notificationId: notification.id },
  });
}

function normalizeTimeWindows(
  windows: ViewingRequestCreateInput["requestedTimeWindows"],
  now: Date,
): { startAt: string; endAt: string }[] {
  const latestEndAt = now.getTime() + MAX_VIEWING_WINDOW_MS;
  return windows.map((window, index) => {
    const startAt = new Date(window.startAt);
    const endAt = new Date(window.endAt);
    if (startAt.getTime() <= now.getTime() || endAt.getTime() > latestEndAt) {
      throw new ApplicationError("INVALID_INPUT", "Viewing windows must be in the next 30 days", [
        {
          path: `requestedTimeWindows.${index}`,
          message: "Choose a future window that ends within 30 days",
        },
      ]);
    }
    return { startAt: startAt.toISOString(), endAt: endAt.toISOString() };
  });
}
