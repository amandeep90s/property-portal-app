import type { EnquiryNotificationEmailSender } from "./enquiry-notification-email.ts";
import type { OutboxEventHandlers } from "./outbox.ts";

function getNotificationId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("notificationId" in payload) ||
    typeof payload.notificationId !== "string"
  ) {
    throw new Error("Invalid service enquiry notification event payload");
  }
  return payload.notificationId;
}

function getServiceEnquiryId(payload: unknown): string {
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("serviceEnquiryId" in payload) ||
    typeof payload.serviceEnquiryId !== "string"
  ) {
    throw new Error("Invalid service enquiry notification record payload");
  }
  return payload.serviceEnquiryId;
}

export function createServiceEnquiryNotificationHandler(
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
      throw new Error("Service enquiry notification record was not found");
    }
    if (notification.status === "SENT") return;

    try {
      if (notification.channel !== "EMAIL") {
        throw new Error(
          "Service enquiry notification must use the EMAIL channel",
        );
      }
      const serviceEnquiryId = getServiceEnquiryId(notification.payload);
      if (!notification.user.email || !notification.user.emailVerifiedAt) {
        throw new Error(
          "Service provider has no verified email address for notifications",
        );
      }

      const enquiries = await prisma.$queryRaw<
        { providerUserId: string; serviceTitle: string }[]
      >`
        SELECT enquiry."provider_user_id" AS "providerUserId",
          service."title" AS "serviceTitle"
        FROM "service_enquiries" enquiry
        JOIN "services" service ON service."id" = enquiry."service_id"
        WHERE enquiry."id" = ${serviceEnquiryId}::uuid
      `;
      const enquiry = enquiries[0];
      if (!enquiry || enquiry.providerUserId !== notification.userId) {
        throw new Error(
          "Service enquiry notification does not match its provider",
        );
      }

      await sendEmail({
        to: notification.user.email,
        subject: "New service enquiry",
        text: `A new enquiry was submitted for your service "${enquiry.serviceTitle}". Sign in to your account to view the customer's contact details.`,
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
