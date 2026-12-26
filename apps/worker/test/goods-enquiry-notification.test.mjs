import assert from "node:assert/strict";
import { test } from "node:test";

import { createGoodsEnquiryNotificationHandler } from "../src/goods-enquiry-notification-handler.ts";

test("sends a minimal goods enquiry email once", async () => {
  const sent = [];
  const updates = [];
  const notification = {
    id: "notification",
    userId: "seller",
    channel: "EMAIL",
    status: "PENDING",
    payload: { goodsEnquiryId: "enquiry" },
    user: { email: "seller@example.com", emailVerifiedAt: new Date() },
  };
  const prisma = {
    notification: {
      findUnique: async () => notification,
      update: async (input) => updates.push(input),
    },
    goodsEnquiry: { findUnique: async () => ({ sellerUserId: "seller", listing: { title: "Test item" } }) },
  };
  const handler = createGoodsEnquiryNotificationHandler(async (email) => sent.push(email));
  await handler({ payload: { notificationId: "notification" } }, prisma);
  assert.deepEqual(sent, [
    {
      to: "seller@example.com",
      subject: "New goods enquiry",
      text: 'A new enquiry was submitted for your goods listing "Test item". Sign in to your account to view and respond to leads.',
      idempotencyKey: "notification",
    },
  ]);
  assert.equal(updates[0].data.status, "SENT");
  notification.status = "SENT";
  await handler({ payload: { notificationId: "notification" } }, prisma);
  assert.equal(sent.length, 1);
});

test("rejects a notification for a different seller", async () => {
  const updates = [];
  const prisma = {
    notification: {
      findUnique: async () => ({
        id: "notification",
        userId: "seller",
        channel: "EMAIL",
        status: "PENDING",
        payload: { goodsEnquiryId: "enquiry" },
        user: { email: "seller@example.com", emailVerifiedAt: new Date() },
      }),
      update: async (input) => updates.push(input),
    },
    goodsEnquiry: { findUnique: async () => ({ sellerUserId: "other", listing: { title: "Test item" } }) },
  };
  const handler = createGoodsEnquiryNotificationHandler(async () => {
    throw new Error("Must not send");
  });
  await assert.rejects(handler({ payload: { notificationId: "notification" } }, prisma), /does not match/);
  assert.equal(updates[0].data.status, "FAILED");
});
