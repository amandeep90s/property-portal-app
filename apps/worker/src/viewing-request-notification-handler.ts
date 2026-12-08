import type { NotificationEmailSender } from "./enquiry-notification-email.ts";
import type { OutboxEventHandlers } from "./outbox.ts";

type ViewingRequestNotificationStatus =
  "REQUESTED" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";

interface ViewingRequestNotificationPayload {
  viewingRequestId: string;
  status: ViewingRequestNotificationStatus;
}

function parseNotificationId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("notificationId" in payload) ||
    typeof payload.notificationId !== "string"
  ) {
    throw new Error("Invalid viewing request notification event payload");
  }
  return payload.notificationId;
}

function parseNotificationPayload(
  payload: unknown,
): ViewingRequestNotificationPayload {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("viewingRequestId" in payload) ||
    typeof payload.viewingRequestId !== "string" ||
    !("status" in payload) ||
    !isViewingRequestNotificationStatus(payload.status)
  ) {
    throw new Error("Invalid viewing request notification payload");
  }
  return { viewingRequestId: payload.viewingRequestId, status: payload.status };
}

function isViewingRequestNotificationStatus(
  value: unknown,
): value is ViewingRequestNotificationStatus {
  return (
    value === "REQUESTED" ||
    value === "CONFIRMED" ||
    value === "DECLINED" ||
    value === "CANCELLED" ||
    value === "COMPLETED"
  );
}

export function createViewingRequestNotificationHandler(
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
      throw new Error("Viewing request notification was not found");
    }
    if (notification.status === "SENT") return;

    try {
      if (
        notification.channel !== "EMAIL" ||
        notification.type !== "VIEWING_REQUEST_STATUS_CHANGED"
      ) {
        throw new Error(
          "Viewing request notification has an invalid channel or type",
        );
      }

      const payload = parseNotificationPayload(notification.payload);
      if (
        !notification.user.email ||
        !notification.user.emailVerifiedAt ||
        notification.user.status !== "ACTIVE" ||
        notification.user.deletedAt
      ) {
        throw new Error(
          "User is not eligible to receive viewing request notifications",
        );
      }

      const viewingRequest = await prisma.viewingRequest.findUnique({
        where: { id: payload.viewingRequestId },
        select: {
          sellerUserId: true,
          customerUserId: true,
          listing: { select: { title: true } },
        },
      });
      if (!viewingRequest) {
        throw new Error("Viewing request notification record was not found");
      }

      const sellerNotification =
        payload.status === "REQUESTED" ||
        payload.status === "CANCELLED" ||
        payload.status === "COMPLETED";
      const recipientUserId = sellerNotification
        ? viewingRequest.sellerUserId
        : viewingRequest.customerUserId;
      if (recipientUserId !== notification.userId) {
        throw new Error(
          "Viewing request notification does not match its recipient",
        );
      }

      const emailContent = createEmailContent(
        payload.status,
        viewingRequest.listing.title,
      );
      await sendEmail({
        to: notification.user.email,
        ...emailContent,
        idempotencyKey: notification.id,
      });

      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: "SENT", sentAt: new Date() },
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

function createEmailContent(
  status: ViewingRequestNotificationStatus,
  listingTitle: string,
): { subject: string; text: string } {
  const contentByStatus: Record<
    ViewingRequestNotificationStatus,
    { subject: string; message: string }
  > = {
    REQUESTED: {
      subject: "New viewing request",
      message: "A customer requested a viewing",
    },
    CONFIRMED: {
      subject: "Viewing request confirmed",
      message: "Your viewing request was confirmed",
    },
    DECLINED: {
      subject: "Viewing request declined",
      message: "Your viewing request was declined",
    },
    CANCELLED: {
      subject: "Viewing request cancelled",
      message: "A viewing request was cancelled",
    },
    COMPLETED: {
      subject: "Viewing marked completed",
      message: "A customer marked the viewing as completed",
    },
  };
  const content = contentByStatus[status];
  return {
    subject: content.subject,
    text: `${content.message} for "${listingTitle}". Sign in to review the request. A viewing request is not a reservation.`,
  };
}
