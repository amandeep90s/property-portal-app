import { resolve } from "node:path";

import { config } from "dotenv";
import { type Job, PgBoss } from "pg-boss";
import pino from "pino";

import { createPrismaClient } from "@repo/db";

import { expireGoods } from "./goods-expiry.ts";
import { createOutboxEventHandlers } from "./handlers.ts";
import { expireListings } from "./listing-expiry.ts";
import {
  dispatchPendingOutboxEvents,
  getOutboxJobEventId,
  OUTBOX_DEAD_LETTER_QUEUE_NAME,
  OUTBOX_MAX_ATTEMPTS,
  OUTBOX_QUEUE_NAME,
  processOutboxEvent,
} from "./outbox.ts";
import { dispatchDueSavedSearchAlerts } from "./saved-search-alerts.ts";

config({
  path: [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), "../../apps/.env")],
});

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const pollIntervalMs = Number(process.env.OUTBOX_POLL_INTERVAL_MS ?? 1000);
if (!Number.isInteger(pollIntervalMs) || pollIntervalMs < 100) {
  throw new Error("OUTBOX_POLL_INTERVAL_MS must be an integer of at least 100");
}
const listingExpiryPollIntervalMs = Number(process.env.LISTING_EXPIRY_POLL_INTERVAL_MS ?? 60_000);
const savedSearchAlertPollIntervalMs = 60_000;
if (!Number.isInteger(listingExpiryPollIntervalMs) || listingExpiryPollIntervalMs < 1_000) {
  throw new Error("LISTING_EXPIRY_POLL_INTERVAL_MS must be an integer of at least 1000");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

const prisma = createPrismaClient(connectionString);
const outboxEventHandlers = createOutboxEventHandlers();
const boss = new PgBoss({
  connectionString,
  application_name: "property-portal-worker",
  supervise: true,
});
const abortController = new AbortController();
let lastListingExpiryRunAt = 0;
let lastGoodsExpiryRunAt = 0;
let lastSavedSearchAlertRunAt = 0;

boss.on("error", (error) => logger.error({ err: error }, "pg-boss error"));
boss.on("warning", (warning) => logger.warn({ warning }, "pg-boss warning"));

function waitForInterval(ms: number): Promise<void> {
  return new Promise<void>((resolveDelay) => {
    const onAbort = () => {
      clearTimeout(timeout);
      resolveDelay();
    };
    const timeout = setTimeout(() => {
      abortController.signal.removeEventListener("abort", onAbort);
      resolveDelay();
    }, ms);
    abortController.signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function runOutboxDispatcher(): Promise<void> {
  while (!abortController.signal.aborted) {
    try {
      const dispatched = await dispatchPendingOutboxEvents(prisma, boss, logger);
      if (dispatched > 0) logger.debug({ dispatched }, "Dispatched pending outbox events");
    } catch (error) {
      logger.error({ err: error }, "Outbox dispatch cycle failed");
    }

    await waitForInterval(pollIntervalMs);
  }
}

async function runMaintenanceLoop(): Promise<void> {
  const intervalMs = Math.min(listingExpiryPollIntervalMs, savedSearchAlertPollIntervalMs);
  while (!abortController.signal.aborted) {
    if (Date.now() - lastListingExpiryRunAt >= listingExpiryPollIntervalMs) {
      lastListingExpiryRunAt = Date.now();
      try {
        const expired = await expireListings(prisma);
        if (expired > 0) logger.info({ expired }, "Expired listings");
      } catch (error) {
        logger.error({ err: error }, "Listing expiry cycle failed");
      }

      if (Date.now() - lastGoodsExpiryRunAt >= listingExpiryPollIntervalMs) {
        lastGoodsExpiryRunAt = Date.now();
        try {
          const expired = await expireGoods(prisma);
          if (expired > 0) logger.info({ expired }, "Expired goods listings");
        } catch (error) {
          logger.error({ err: error }, "Goods expiry cycle failed");
        }
      }
    }

    if (Date.now() - lastSavedSearchAlertRunAt >= savedSearchAlertPollIntervalMs) {
      lastSavedSearchAlertRunAt = Date.now();
      try {
        const queued = await dispatchDueSavedSearchAlerts(prisma);
        if (queued > 0) logger.info({ queued }, "Queued saved-search alert digests");
      } catch (error) {
        logger.error({ err: error }, "Saved-search alert dispatch cycle failed");
      }
    }

    await waitForInterval(intervalMs);
  }
}

async function startWorker(): Promise<void> {
  await boss.start();
  await boss.createQueue(OUTBOX_DEAD_LETTER_QUEUE_NAME, { retryLimit: 0 });
  await boss.createQueue(OUTBOX_QUEUE_NAME, {
    retryLimit: OUTBOX_MAX_ATTEMPTS - 1,
    retryDelay: 60,
    retryBackoff: true,
    retryDelayMax: 3600,
    deadLetter: OUTBOX_DEAD_LETTER_QUEUE_NAME,
    retentionSeconds: 60 * 60 * 24 * 30,
  });

  await boss.work<OutboxJobData, void>(
    OUTBOX_QUEUE_NAME,
    { localConcurrency: 5 },
    async (jobs: Job<OutboxJobData>[]) => {
      for (const job of jobs) {
        const eventId = getOutboxJobEventId(job.data);
        await processOutboxEvent(eventId, prisma, outboxEventHandlers);
      }
    },
  );

  logger.info({ registeredEventHandlers: Object.keys(outboxEventHandlers).length }, "Background worker started");
  void runOutboxDispatcher();
  void runMaintenanceLoop();
}

async function stopWorker(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "Stopping background worker");
  abortController.abort();
  await boss.stop({ graceful: true, timeout: 30_000 });
  await prisma.$disconnect();
}

process.once("SIGINT", () => void stopWorker("SIGINT"));
process.once("SIGTERM", () => void stopWorker("SIGTERM"));

void startWorker().catch(async (error: unknown) => {
  logger.fatal({ err: error }, "Background worker failed to start");
  abortController.abort();
  await boss.stop({ graceful: false }).catch(() => undefined);
  await prisma.$disconnect().catch(() => undefined);
  process.exitCode = 1;
});

interface OutboxJobData {
  eventId: string;
}
