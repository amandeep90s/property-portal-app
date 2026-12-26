import assert from "node:assert/strict";
import { test } from "node:test";

import { createViewingRequestNotificationHandler } from "../src/viewing-request-notification-handler.ts";

const notificationId = "018f0000-0000-7000-8000-000000000001";
const viewingRequestId = "018f0000-0000-7000-8000-000000000002";
const sellerId = "018f0000-0000-7000-8000-000000000003";
const customerId = "018f0000-0000-7000-8000-000000000004";

function createPrisma({ status = "REQUESTED", notificationStatus = "PENDING", userId = sellerId } = {}) {
  const notification = {
    id: notificationId,
    userId,
    channel: "EMAIL",
    status: notificationStatus,
    type: "VIEWING_REQUEST_STATUS_CHANGED",
    payload: { viewingRequestId, status },
    user: {
      email: userId === sellerId ? "seller@example.com" : "customer@example.com",
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
      status: "ACTIVE",
      deletedAt: null,
    },
  };
  const updates = [];
  const requestLookups = [];
  const prisma = {
    notification: {
      findUnique: async () => notification,
      update: async (input) => updates.push(input),
    },
    viewingRequest: {
      findUnique: async (input) => {
        requestLookups.push(input);
        return {
          sellerUserId: sellerId,
          customerUserId: customerId,
          listing: { title: "Test listing" },
        };
      },
    },
  };
  return { prisma, notification, updates, requestLookups };
}

test("sends a minimal seller email when a viewing is requested", async () => {
  const { prisma, updates } = createPrisma();
  const sentEmails = [];
  const handler = createViewingRequestNotificationHandler(async (email) => {
    sentEmails.push(email);
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(sentEmails, [
    {
      to: "seller@example.com",
      subject: "New viewing request",
      text: 'A customer requested a viewing for "Test listing". Sign in to review the request. A viewing request is not a reservation.',
      idempotencyKey: notificationId,
    },
  ]);
  assert.equal(updates[0].data.status, "SENT");
  assert.ok(updates[0].data.sentAt instanceof Date);
});

test("notifies the customer of a decision without including contact details", async () => {
  const { prisma } = createPrisma({ status: "CONFIRMED", userId: customerId });
  const sentEmails = [];
  const handler = createViewingRequestNotificationHandler(async (email) => {
    sentEmails.push(email);
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.equal(sentEmails[0].to, "customer@example.com");
  assert.equal(sentEmails[0].subject, "Viewing request confirmed");
  assert.match(sentEmails[0].text, /Test listing/);
  assert.doesNotMatch(sentEmails[0].text, /phone|contact/i);
});

test("does not resend sent notifications and rejects a mismatched recipient", async () => {
  const alreadySent = createPrisma({ notificationStatus: "SENT" });
  const handler = createViewingRequestNotificationHandler(async () => {
    throw new Error("Email must not be sent twice");
  });
  await handler({ payload: { notificationId } }, alreadySent.prisma);
  assert.deepEqual(alreadySent.requestLookups, []);
  assert.deepEqual(alreadySent.updates, []);

  const mismatched = createPrisma({ userId: customerId });
  await assert.rejects(handler({ payload: { notificationId } }, mismatched.prisma), /recipient/);
  assert.deepEqual(mismatched.updates, [
    {
      where: { id: notificationId },
      data: { status: "FAILED" },
    },
  ]);
});
