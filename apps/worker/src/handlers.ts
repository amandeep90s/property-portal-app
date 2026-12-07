import { ENQUIRY_NOTIFICATION_REQUESTED_EVENT } from "@repo/db";
import type { OutboxEventHandlers } from "./outbox.ts";
import { createEnquiryNotificationHandler } from "./enquiry-notification-handler.ts";
import { createResendEmailSender } from "./enquiry-notification-email.ts";

export function createOutboxEventHandlers(): OutboxEventHandlers {
  return {
    [ENQUIRY_NOTIFICATION_REQUESTED_EVENT]: createEnquiryNotificationHandler(
      createResendEmailSender({
        apiKey: process.env.RESEND_API_KEY,
        from: process.env.EMAIL_FROM,
      }),
    ),
  };
}
