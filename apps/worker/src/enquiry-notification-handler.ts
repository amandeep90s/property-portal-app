import type { EnquiryNotificationEmailSender } from "./enquiry-notification-email.ts";
import type { OutboxEventHandlers } from "./outbox.ts";

function getNotificationId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("notificationId" in payload) ||
    typeof payload.notificationId !== "string"
  ) {
    throw new Error("Invalid enquiry notification event payload");
  }
  return payload.notificationId;
}

function getEnquiryId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("enquiryId" in payload) ||
    typeof payload.enquiryId !== "string"
  ) {
    throw new Error("Invalid enquiry notification record payload");
  }
  return payload.enquiryId;
}

export function createEnquiryNotificationHandler(
  sendEmail: EnquiryNotificationEmailSender,
): OutboxEventHandlers[string] {
  return async (event, prisma) => {
    const notificationId = getNotificationId(event.payload);
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        userId: true,
        channel: true,
        status: true,
        payload: true,
        user: {
          select: {
            email: true,
            emailVerifiedAt: true,
          },
        },
      },
    });

    if (!notification) {
      throw new Error("Enquiry notification record was not found");
    }
    if (notification.status === "SENT") return;

    try {
      if (notification.channel !== "EMAIL") {
        throw new Error("Enquiry notification must use the EMAIL channel");
      }
      const enquiryId = getEnquiryId(notification.payload);
      if (!notification.user.email || !notification.user.emailVerifiedAt) {
        throw new Error(
          "Seller has no verified email address for notifications",
        );
      }

      const enquiry = await prisma.enquiry.findUnique({
        where: { id: enquiryId },
        select: {
          sellerUserId: true,
          listing: { select: { title: true } },
        },
      });
      if (!enquiry || enquiry.sellerUserId !== notification.userId) {
        throw new Error("Enquiry notification does not match its seller");
      }

      await sendEmail({
        to: notification.user.email,
        subject: "New property enquiry",
        text: `A new enquiry was submitted for your listing "${enquiry.listing.title}". Sign in to your account to view and respond to leads.`,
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
