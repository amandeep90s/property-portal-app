import type { EnquiryNotificationEmailSender } from "./enquiry-notification-email.ts";
import type { OutboxEventHandlers } from "./outbox.ts";

function isRecord(payload: unknown): payload is Record<string, unknown> {
  return (
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
  );
}

function payloadId(
  payload: unknown,
  key: "notificationId" | "goodsEnquiryId",
): string {
  if (!isRecord(payload) || typeof payload[key] !== "string") {
    throw new Error(`Invalid goods enquiry notification payload: ${key}`);
  }
  return payload[key];
}

export function createGoodsEnquiryNotificationHandler(
  sendEmail: EnquiryNotificationEmailSender,
): OutboxEventHandlers[string] {
  return async (event, prisma) => {
    const notificationId = payloadId(event.payload, "notificationId");
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: {
        id: true,
        userId: true,
        channel: true,
        status: true,
        payload: true,
        user: { select: { email: true, emailVerifiedAt: true } },
      },
    });
    if (!notification)
      throw new Error("Goods enquiry notification record was not found");
    if (notification.status === "SENT") return;
    try {
      if (notification.channel !== "EMAIL")
        throw new Error(
          "Goods enquiry notification must use the EMAIL channel",
        );
      if (!notification.user.email || !notification.user.emailVerifiedAt)
        throw new Error(
          "Seller has no verified email address for notifications",
        );
      const enquiry = await prisma.goodsEnquiry.findUnique({
        where: { id: payloadId(notification.payload, "goodsEnquiryId") },
        select: { sellerUserId: true, listing: { select: { title: true } } },
      });
      if (!enquiry || enquiry.sellerUserId !== notification.userId)
        throw new Error("Goods enquiry notification does not match its seller");
      await sendEmail({
        to: notification.user.email,
        subject: "New goods enquiry",
        text: `A new enquiry was submitted for your goods listing "${enquiry.listing.title}". Sign in to your account to view and respond to leads.`,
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
