import assert from "node:assert/strict";
import { test } from "node:test";

import { createServiceEnquiryNotificationHandler } from "../src/service-enquiry-notification-handler.ts";

const notificationId = "018f0000-0000-7000-8000-000000000001";
const serviceEnquiryId = "018f0000-0000-7000-8000-000000000002";
const providerId = "018f0000-0000-7000-8000-000000000003";

function createPrisma(status = "PENDING") {
  const notification = {
    id: notificationId,
    userId: providerId,
    channel: "EMAIL",
    status,
    payload: { serviceEnquiryId },
    user: {
      email: "provider@example.com",
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
  };
  const updates = [];
  const prisma = {
    notification: {
      findUnique: async () => notification,
      update: async (input) => updates.push(input),
    },
    $queryRaw: async () => [{ providerUserId: providerId, serviceTitle: "Test service" }],
  };
  return { prisma, updates };
}

test("sends a minimal service enquiry email and records successful delivery", async () => {
  const { prisma, updates } = createPrisma();
  const sentEmails = [];
  const handler = createServiceEnquiryNotificationHandler(async (email) => {
    sentEmails.push(email);
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(sentEmails, [
    {
      to: "provider@example.com",
      subject: "New service enquiry",
      text: 'A new enquiry was submitted for your service "Test service". Sign in to your account to view the customer\'s contact details.',
      idempotencyKey: notificationId,
    },
  ]);
  assert.equal(updates[0].where.id, notificationId);
  assert.equal(updates[0].data.status, "SENT");
  assert.ok(updates[0].data.sentAt instanceof Date);
});

test("does not resend an already-sent service enquiry notification", async () => {
  const { prisma, updates } = createPrisma("SENT");
  const handler = createServiceEnquiryNotificationHandler(async () => {
    throw new Error("Email must not be sent twice");
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(updates, []);
});
