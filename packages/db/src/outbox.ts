import type { Prisma } from "./generated/prisma/client.js";

export const ENQUIRY_NOTIFICATION_REQUESTED_EVENT =
  "ENQUIRY_NOTIFICATION_REQUESTED";
export const SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT =
  "SERVICE_ENQUIRY_NOTIFICATION_REQUESTED";
export const GOODS_ENQUIRY_NOTIFICATION_REQUESTED_EVENT =
  "GOODS_ENQUIRY_NOTIFICATION_REQUESTED";
export const SAVED_SEARCH_ALERT_REQUESTED_EVENT =
  "SAVED_SEARCH_ALERT_REQUESTED";
export const VIEWING_REQUEST_NOTIFICATION_REQUESTED_EVENT =
  "VIEWING_REQUEST_NOTIFICATION_REQUESTED";

export interface OutboxEventInput {
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  payload: Prisma.InputJsonValue;
  availableAt?: Date;
}

/**
 * Persist an outbox event through the same Prisma transaction as its domain change.
 * Call this with the transaction client passed to `$transaction`.
 */
export function appendOutboxEvent(
  transaction: Prisma.TransactionClient,
  event: OutboxEventInput,
) {
  return transaction.outboxEvent.create({ data: event });
}
