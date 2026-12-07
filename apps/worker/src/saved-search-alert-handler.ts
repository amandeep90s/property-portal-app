import type { PrismaClient } from "@repo/db";
import type { NotificationEmailSender } from "./enquiry-notification-email.ts";
import type { OutboxEventHandlers } from "./outbox.ts";

interface SavedSearchAlertPayload {
  savedSearchId: string;
  alertFrequency: "DAILY" | "WEEKLY";
  criteriaUpdatedAt: string;
  listingIds: string[];
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f-]{36}$/i.test(value);
}

function parseNotificationId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("notificationId" in payload) ||
    typeof payload.notificationId !== "string"
  ) {
    throw new Error("Invalid saved-search alert event payload");
  }
  return payload.notificationId;
}

function parseAlertPayload(payload: unknown): SavedSearchAlertPayload {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("savedSearchId" in payload) ||
    typeof payload.savedSearchId !== "string" ||
    !("alertFrequency" in payload) ||
    (payload.alertFrequency !== "DAILY" &&
      payload.alertFrequency !== "WEEKLY") ||
    !("criteriaUpdatedAt" in payload) ||
    typeof payload.criteriaUpdatedAt !== "string" ||
    !Number.isFinite(Date.parse(payload.criteriaUpdatedAt)) ||
    !("listingIds" in payload) ||
    !Array.isArray(payload.listingIds) ||
    payload.listingIds.length === 0 ||
    payload.listingIds.length > 10 ||
    !payload.listingIds.every(isUuid)
  ) {
    throw new Error("Invalid saved-search alert notification payload");
  }
  return {
    savedSearchId: payload.savedSearchId,
    alertFrequency: payload.alertFrequency,
    criteriaUpdatedAt: payload.criteriaUpdatedAt,
    listingIds: payload.listingIds,
  };
}

export function createSavedSearchAlertHandler(
  sendEmail: NotificationEmailSender,
): OutboxEventHandlers[string] {
  return async (event, prisma) => {
    const notificationId = parseNotificationId(event.payload);
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        userId: true,
        channel: true,
        status: true,
        type: true,
        payload: true,
        user: {
          select: {
            email: true,
            emailVerifiedAt: true,
            status: true,
            deletedAt: true,
          },
        },
      },
    });

    if (!notification) {
      throw new Error("Saved-search alert notification was not found");
    }
    if (notification.status === "SENT") return;

    try {
      if (
        notification.channel !== "EMAIL" ||
        notification.type !== "SAVED_SEARCH_ALERT"
      ) {
        throw new Error(
          "Saved-search alert notification has an invalid channel or type",
        );
      }
      const payload = parseAlertPayload(notification.payload);
      if (!notification.user.email || !notification.user.emailVerifiedAt) {
        throw new Error(
          "User has no verified email address for saved-search alerts",
        );
      }
      if (
        notification.user.status !== "ACTIVE" ||
        notification.user.deletedAt
      ) {
        throw new Error("User is not eligible to receive saved-search alerts");
      }

      const savedSearch = await prisma.savedSearch.findUnique({
        where: { id: payload.savedSearchId },
        select: { userId: true, alertFrequency: true, updatedAt: true },
      });
      if (
        !savedSearch ||
        savedSearch.userId !== notification.userId ||
        savedSearch.alertFrequency !== payload.alertFrequency ||
        savedSearch.updatedAt.toISOString() !== payload.criteriaUpdatedAt
      ) {
        await prisma.notification.update({
          where: { id: notification.id },
          data: { status: "SENT", sentAt: new Date() },
        });
        return;
      }

      const listings = await prisma.listing.findMany({
        where: {
          id: { in: payload.listingIds },
          status: "PUBLISHED",
          deletedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          seller: { is: { status: "ACTIVE", deletedAt: null } },
        },
        select: {
          title: true,
          cityName: true,
          locality: { select: { name: true } },
        },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      });
      if (listings.length === 0) {
        await prisma.notification.update({
          where: { id: notification.id },
          data: { status: "SENT", sentAt: new Date() },
        });
        return;
      }

      const listingLines = listings.map(
        (listing) =>
          `- ${listing.title} (${listing.locality?.name ?? listing.cityName})`,
      );
      await sendEmail({
        to: notification.user.email,
        subject: "New properties match your saved search",
        text: [
          "These newly published properties match one of your saved searches:",
          ...listingLines,
          "",
          "Sign in to browse the listings.",
        ].join("\n"),
        idempotencyKey: notification.id,
      });

      const sentAt = new Date();
      await prisma.$transaction(async (transaction) => {
        await transaction.$executeRaw`
          UPDATE "saved_searches"
          SET "last_notified_at" = ${sentAt}
          WHERE "id" = ${payload.savedSearchId}::uuid
            AND "user_id" = ${notification.userId}::uuid
            AND "alert_frequency" = ${payload.alertFrequency}::alert_frequency
            AND "updated_at" = ${new Date(payload.criteriaUpdatedAt)}
        `;
        await transaction.notification.update({
          where: { id: notification.id },
          data: { status: "SENT", sentAt },
        });
      });
    } catch (error) {
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: "FAILED" },
      });
      throw error;
    }
  };
}
