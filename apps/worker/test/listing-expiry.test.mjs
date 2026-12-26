import assert from "node:assert/strict";
import { test } from "node:test";

import { expireListings } from "../src/listing-expiry.ts";

const listingId = "018f0000-0000-7000-8000-000000000001";
const imageId = "018f0000-0000-7000-8000-000000000002";

test("snapshots expired listing image IDs into the same transaction's outbox event", async () => {
  const audits = [];
  const outboxEvents = [];
  const prisma = {
    $transaction: async (callback) =>
      callback({
        $queryRaw: async () => [{ id: listingId, previousStatus: "PUBLISHED" }],
        auditLog: { createMany: async ({ data }) => audits.push(...data) },
        listingImage: {
          findMany: async (query) => {
            assert.deepEqual(query.where.listingId.in, [listingId]);
            return [{ id: imageId, listingId }];
          },
        },
        outboxEvent: { create: async ({ data }) => outboxEvents.push(data) },
      }),
  };

  assert.equal(await expireListings(prisma), 1);
  assert.equal(audits.length, 1);
  assert.deepEqual(outboxEvents, [
    {
      aggregateType: "LISTING",
      aggregateId: listingId,
      eventType: "LISTING_MEDIA_CLEANUP_REQUESTED",
      payload: { imageIds: [imageId], mode: "REMOVE_ALL" },
    },
  ]);
});

test("does not enqueue cleanup when an expired listing has no images", async () => {
  let cleanupQueued = false;
  const prisma = {
    $transaction: async (callback) =>
      callback({
        $queryRaw: async () => [{ id: listingId, previousStatus: "PAUSED" }],
        auditLog: { createMany: async () => undefined },
        listingImage: { findMany: async () => [] },
        outboxEvent: { create: async () => (cleanupQueued = true) },
      }),
  };

  assert.equal(await expireListings(prisma), 1);
  assert.equal(cleanupQueued, false);
});
