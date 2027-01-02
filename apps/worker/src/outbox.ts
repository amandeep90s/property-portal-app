import type { PgBoss } from "pg-boss";
import type { Logger } from "pino";

import type { OutboxEvent, PrismaClient } from "@repo/db";

export const OUTBOX_QUEUE_NAME = "outbox-events";
export const OUTBOX_DEAD_LETTER_QUEUE_NAME = "outbox-events-dead-letter";
export const OUTBOX_MAX_ATTEMPTS = 10;
const DISPATCH_BATCH_SIZE = 100;

export type OutboxEventHandler = (event: OutboxEvent, prisma: PrismaClient) => Promise<void>;

export type OutboxEventHandlers = Readonly<Record<string, OutboxEventHandler>>;

interface OutboxJobData {
  eventId: string;
}

export async function dispatchPendingOutboxEvents(prisma: PrismaClient, boss: PgBoss, logger: Logger): Promise<number> {
  const events = await prisma.outboxEvent.findMany({
    where: {
      processedAt: null,
      availableAt: { lte: new Date() },
      attemptCount: { lt: OUTBOX_MAX_ATTEMPTS },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: DISPATCH_BATCH_SIZE,
    select: { id: true, eventType: true },
  });

  if (events.length === 0) return 0;

  try {
    const inserted = await boss.insert(
      OUTBOX_QUEUE_NAME,
      events.map((event) => ({
        data: { eventId: event.id } satisfies OutboxJobData,
        singletonKey: event.id,
      })),
    );
    return inserted?.length ?? 0;
  } catch (batchError) {
    logger.warn({ err: batchError, count: events.length }, "Batch outbox enqueue failed; falling back per event");
  }

  let dispatched = 0;
  for (const event of events) {
    try {
      const jobId = await boss.send(OUTBOX_QUEUE_NAME, { eventId: event.id } satisfies OutboxJobData, {
        singletonKey: event.id,
      });
      if (jobId) dispatched += 1;
    } catch (error) {
      logger.error({ err: error, eventId: event.id, eventType: event.eventType }, "Failed to enqueue outbox event");
    }
  }

  return dispatched;
}

export async function processOutboxEvent(
  eventId: string,
  prisma: PrismaClient,
  handlers: OutboxEventHandlers,
): Promise<void> {
  const event = await prisma.outboxEvent.findUnique({ where: { id: eventId } });
  if (!event || event.processedAt) return;

  await prisma.outboxEvent.update({
    where: { id: event.id },
    data: { attemptCount: { increment: 1 } },
  });

  try {
    const handler = handlers[event.eventType];
    if (!handler) {
      throw new Error(`No worker handler registered for ${event.eventType}`);
    }

    await handler(event, prisma);
    await prisma.outboxEvent.updateMany({
      where: { id: event.id, processedAt: null },
      data: { processedAt: new Date(), lastErrorCode: null },
    });
  } catch (error) {
    const backoffSeconds = Math.min(60 * 2 ** Math.min(event.attemptCount, 6), 3600);
    const errorCode =
      error instanceof Error && "code" in error && typeof error.code === "string"
        ? error.code.slice(0, 120)
        : "OUTBOX_HANDLER_FAILED";

    await prisma.outboxEvent.updateMany({
      where: { id: event.id, processedAt: null },
      data: {
        availableAt: new Date(Date.now() + backoffSeconds * 1000),
        lastErrorCode: errorCode,
      },
    });
    throw error;
  }
}

export function getOutboxJobEventId(data: unknown): string {
  if (typeof data !== "object" || data === null || !("eventId" in data) || typeof data.eventId !== "string") {
    throw new Error("Invalid outbox job payload");
  }
  return data.eventId;
}
