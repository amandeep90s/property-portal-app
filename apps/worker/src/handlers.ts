import {
  ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
  GOODS_ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
  LISTING_MEDIA_CLEANUP_REQUESTED_EVENT,
  SAVED_SEARCH_ALERT_REQUESTED_EVENT,
  SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
  VIEWING_REQUEST_NOTIFICATION_REQUESTED_EVENT,
} from "@repo/db";

import { createResendEmailSender } from "./enquiry-notification-email.ts";
import { createEnquiryNotificationHandler } from "./enquiry-notification-handler.ts";
import { createGoodsEnquiryNotificationHandler } from "./goods-enquiry-notification-handler.ts";
import { createListingMediaCleanupHandler } from "./listing-media-cleanup-handler.ts";
import type { OutboxEventHandlers } from "./outbox.ts";
import { createSavedSearchAlertHandler } from "./saved-search-alert-handler.ts";
import { createServiceEnquiryNotificationHandler } from "./service-enquiry-notification-handler.ts";
import { createViewingRequestNotificationHandler } from "./viewing-request-notification-handler.ts";

export function createOutboxEventHandlers(): OutboxEventHandlers {
  const sendEmail = createResendEmailSender({
    apiKey: process.env.RESEND_API_KEY,
    from: process.env.EMAIL_FROM,
  });
  return {
    [ENQUIRY_NOTIFICATION_REQUESTED_EVENT]: createEnquiryNotificationHandler(sendEmail),
    [GOODS_ENQUIRY_NOTIFICATION_REQUESTED_EVENT]: createGoodsEnquiryNotificationHandler(sendEmail),
    [SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT]: createServiceEnquiryNotificationHandler(sendEmail),
    [SAVED_SEARCH_ALERT_REQUESTED_EVENT]: createSavedSearchAlertHandler(sendEmail),
    [VIEWING_REQUEST_NOTIFICATION_REQUESTED_EVENT]: createViewingRequestNotificationHandler(sendEmail),
    [LISTING_MEDIA_CLEANUP_REQUESTED_EVENT]: createListingMediaCleanupHandler(),
  };
}
