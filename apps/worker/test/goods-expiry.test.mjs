import assert from "node:assert/strict";
import { test } from "node:test";

import { expireGoods } from "../src/goods-expiry.ts";

test("expires goods in batches and audits each transition", async () => {
  const batches = [
    Array.from({ length: 500 }, (_, id) => ({ id: String(id), previousStatus: "PUBLISHED" })),
    [{ id: "paused", previousStatus: "PAUSED" }],
  ];
  const audits = [];
  const queries = [];
  const prisma = {
    $transaction: async (callback) =>
      callback({
        $queryRaw: async (strings) => {
          queries.push(strings.join("?"));
          return batches.shift();
        },
        auditLog: { createMany: async ({ data }) => audits.push(...data) },
      }),
  };
  assert.equal(await expireGoods(prisma), 501);
  assert.equal(queries.length, 2);
  assert.match(queries[0], /FOR UPDATE SKIP LOCKED/);
  assert.equal(audits.length, 501);
  assert.deepEqual(audits[500], {
    action: "GOODS_LISTING_EXPIRED",
    entityType: "GOODS_LISTING",
    entityId: "paused",
    metadata: { from: "PAUSED", to: "EXPIRED" },
  });
});

test("propagates expiry transaction errors", async () => {
  const error = new Error("database unavailable");
  await assert.rejects(
    expireGoods({
      $transaction: async () => {
        throw error;
      },
    }),
    error,
  );
});
