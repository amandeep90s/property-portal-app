import type { Prisma } from "./generated/prisma/client.js";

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
