import {
  ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
  SAVED_SEARCH_ALERT_REQUESTED_EVENT,
} from "@repo/db";
import type { OutboxEventHandlers } from "./outbox.ts";
import { createEnquiryNotificationHandler } from "./enquiry-notification-handler.ts";
import { createResendEmailSender } from "./enquiry-notification-email.ts";
import { createSavedSearchAlertHandler } from "./saved-search-alert-handler.ts";

export function createOutboxEventHandlers(): OutboxEventHandlers {
  const sendEmail = createResendEmailSender({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
  });
  return {
    [ENQUIRY_NOTIFICATION_REQUESTED_EVENT]:
      createEnquiryNotificationHandler(sendEmail),
    [SAVED_SEARCH_ALERT_REQUESTED_EVENT]:
      createSavedSearchAlertHandler(sendEmail),
  };
}
