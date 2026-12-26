import assert from "node:assert/strict";
import { test } from "node:test";

import { SAVED_SEARCH_ALERT_REQUESTED_EVENT } from "@repo/db";

import { createSavedSearchAlertHandler } from "../src/saved-search-alert-handler.ts";
import { dispatchDueSavedSearchAlerts } from "../src/saved-search-alerts.ts";

const now = new Date("2026-12-07T04:00:00.000Z");
const searchId = "018f0000-0000-7000-8000-000000000001";
const userId = "018f0000-0000-7000-8000-000000000002";
const notificationId = "018f0000-0000-7000-8000-000000000003";
const listingId = "018f0000-0000-7000-8000-000000000004";
const criteriaUpdatedAt = new Date("2026-12-01T04:00:00.000Z");

function createDueSearch(overrides = {}) {
  return {
    id: searchId,
    userId,
    criteria: { purpose: "SALE", cityName: "Pathankot", sort: "newest" },
    alertFrequency: "DAILY",
    lastCheckedAt: new Date("2026-12-05T04:00:00.000Z"),
    createdAt: new Date("2026-12-01T04:00:00.000Z"),
    updatedAt: criteriaUpdatedAt,
    ...overrides,
  };
}

function createDispatcher(searches, listings) {
  const queries = [];
  const cursorUpdates = [];
  const notifications = [];
  const outboxEvents = [];
  const transaction = {
    $queryRaw: async (strings, ...values) => {
      queries.push({ sql: strings.join("?"), values });
      return queries.length === 1 ? searches : listings;
    },
    $executeRaw: async (strings, ...values) => {
      cursorUpdates.push({ sql: strings.join("?"), values });
      return 1;
    },
    notification: {
      create: async (input) => notifications.push(input),
    },
    outboxEvent: {
      create: async (input) => outboxEvents.push(input),
    },
  };
  const prisma = {
    $transaction: async (callback) => callback(transaction),
  };
  return { prisma, queries, cursorUpdates, notifications, outboxEvents };
}

test("queues one transactional email outbox event for a due search with public matches", async () => {
  const { prisma, queries, cursorUpdates, notifications, outboxEvents } = createDispatcher(
    [createDueSearch()],
    [{ id: listingId }],
  );

  assert.equal(await dispatchDueSavedSearchAlerts(prisma, now), 1);
  assert.equal(queries.length, 2);
  assert.match(queries[1].sql, /listing\."status" = 'PUBLISHED'/);
  assert.match(queries[1].sql, /listing\."expires_at" > \?/);
  assert.match(queries[1].sql, /->>'minPrice' IS NULL/);
  assert.equal(cursorUpdates.length, 1);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].data.channel, "EMAIL");
  assert.equal(notifications[0].data.type, "SAVED_SEARCH_ALERT");
  assert.deepEqual(notifications[0].data.payload.listingIds, [listingId]);
  assert.equal(outboxEvents.length, 1);
  assert.equal(outboxEvents[0].data.eventType, SAVED_SEARCH_ALERT_REQUESTED_EVENT);
  assert.deepEqual(outboxEvents[0].data.payload, {
    notificationId: notifications[0].data.id,
  });
});

test("advances the digest window without emitting an empty email", async () => {
  const { prisma, queries, cursorUpdates, notifications, outboxEvents } = createDispatcher(
    [createDueSearch({ alertFrequency: "WEEKLY" })],
    [],
  );

  assert.equal(await dispatchDueSavedSearchAlerts(prisma, now), 0);
  assert.equal(queries.length, 2);
  assert.equal(cursorUpdates.length, 1);
  assert.equal(notifications.length, 0);
  assert.equal(outboxEvents.length, 0);
});

function createAlertPrisma({
  notificationStatus = "PENDING",
  frequency = "DAILY",
  updatedAt = criteriaUpdatedAt,
  listings = [{ title: "Sunny plot", cityName: "Pathankot", locality: { name: "Model Town" } }],
} = {}) {
  const updates = [];
  const notification = {
    id: notificationId,
    userId,
    channel: "EMAIL",
    status: notificationStatus,
    type: "SAVED_SEARCH_ALERT",
    payload: {
      savedSearchId: searchId,
      alertFrequency: "DAILY",
      criteriaUpdatedAt: criteriaUpdatedAt.toISOString(),
      listingIds: [listingId],
    },
    user: {
      email: "customer@example.com",
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
      status: "ACTIVE",
      deletedAt: null,
    },
  };
  const transaction = {
    $executeRaw: async (strings, ...values) => updates.push({ sql: strings.join("?"), values }),
    notification: {
      update: async (input) => updates.push(input),
    },
  };
  return {
    notification,
    updates,
    prisma: {
      notification: {
        findUnique: async () => notification,
        update: async (input) => updates.push(input),
      },
      savedSearch: {
        findUnique: async () => ({ userId, alertFrequency: frequency, updatedAt }),
      },
      listing: { findMany: async () => listings },
      $transaction: async (callback) => callback(transaction),
    },
  };
}

test("sends a minimal digest of currently public listings and marks it sent", async () => {
  const { prisma, updates } = createAlertPrisma();
  const sentEmails = [];
  const handler = createSavedSearchAlertHandler(async (email) => sentEmails.push(email));

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(sentEmails, [
    {
      to: "customer@example.com",
      subject: "New properties match your saved search",
      text: [
        "These newly published properties match one of your saved searches:",
        "- Sunny plot (Model Town)",
        "",
        "Sign in to browse the listings.",
      ].join("\n"),
      idempotencyKey: notificationId,
    },
  ]);
  assert.equal(updates[0].sql.includes('"last_notified_at"'), true);
  assert.equal(updates[1].data.status, "SENT");
});

test("suppresses queued alerts when the user has turned them off or changed criteria", async () => {
  for (const options of [{ frequency: "OFF" }, { updatedAt: new Date("2026-12-02T04:00:00.000Z") }]) {
    const { prisma, updates } = createAlertPrisma(options);
    const sendEmail = async () => {
      throw new Error("Stale alert must not be sent");
    };
    const handler = createSavedSearchAlertHandler(sendEmail);

    await handler({ payload: { notificationId } }, prisma);

    assert.equal(updates.length, 1);
    assert.equal(updates[0].data.status, "SENT");
  }
});

test("does not resend an alert notification already marked sent", async () => {
  const { prisma, updates } = createAlertPrisma({ notificationStatus: "SENT" });
  const handler = createSavedSearchAlertHandler(async () => {
    throw new Error("Sent alerts must not be resent");
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(updates, []);
});
