import assert from "node:assert/strict";
import { test } from "node:test";

import { createResendEmailSender } from "../src/enquiry-notification-email.ts";
import { createEnquiryNotificationHandler } from "../src/enquiry-notification-handler.ts";

const notificationId = "018f0000-0000-7000-8000-000000000001";
const enquiryId = "018f0000-0000-7000-8000-000000000002";
const sellerId = "018f0000-0000-7000-8000-000000000003";

function createPrisma(status = "PENDING") {
  const notification = {
    id: notificationId,
    userId: sellerId,
    channel: "EMAIL",
    status,
    payload: { enquiryId },
    user: {
      email: "seller@example.com",
      emailVerifiedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
  };
  const updates = [];
  const prisma = {
    notification: {
      findUnique: async () => notification,
      update: async (input) => updates.push(input),
    },
    enquiry: {
      findUnique: async () => ({
        sellerUserId: sellerId,
        listing: { title: "Test listing" },
      }),
    },
  };
  return { prisma, notification, updates };
}

test("sends a minimal seller email and records successful delivery", async () => {
  const { prisma, updates } = createPrisma();
  const sentEmails = [];
  const handler = createEnquiryNotificationHandler(async (email) => {
    sentEmails.push(email);
  });

  await handler({ payload: { notificationId } }, prisma);

  assert.equal(sentEmails.length, 1);
  assert.equal(sentEmails[0].to, "seller@example.com");
  assert.equal(sentEmails[0].subject, "New property enquiry");
  assert.equal(
    sentEmails[0].text,
    'Grihzo | New property enquiry\n\nA new enquiry was submitted for your listing "Test listing".\nSign in to your account to view and respond to leads.',
  );
  assert.match(sentEmails[0].html, /New property enquiry/);
  assert.match(sentEmails[0].html, /Test listing/);
  assert.equal(sentEmails[0].idempotencyKey, notificationId);
  assert.equal(updates[0].where.id, notificationId);
  assert.equal(updates[0].data.status, "SENT");
  assert.ok(updates[0].data.sentAt instanceof Date);
});

test("does not resend notifications already marked as sent", async () => {
  const { prisma, updates } = createPrisma("SENT");
  const sendEmail = async () => {
    throw new Error("Email must not be sent twice");
  };
  const handler = createEnquiryNotificationHandler(sendEmail);

  await handler({ payload: { notificationId } }, prisma);

  assert.deepEqual(updates, []);
});

test("marks failed delivery for retry and rethrows the provider error", async () => {
  const { prisma, updates } = createPrisma();
  const providerError = new Error("temporary provider failure");
  const handler = createEnquiryNotificationHandler(async () => {
    throw providerError;
  });

  await assert.rejects(handler({ payload: { notificationId } }, prisma), (error) => error === providerError);
  assert.deepEqual(updates, [
    {
      where: { id: notificationId },
      data: { status: "FAILED" },
    },
  ]);
});

test("sends through Resend with a stable idempotency key", async () => {
  let requestUrl;
  let requestOptions;
  const sender = createResendEmailSender(
    { apiKey: "test-key", from: "Grihzo <no-reply@example.com>" },
    async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return new Response(null, { status: 200 });
    },
  );

  await sender({
    to: "seller@example.com",
    subject: "New property enquiry",
    text: "A new enquiry was submitted.",
    idempotencyKey: notificationId,
  });

  assert.equal(requestUrl, "https://api.resend.com/emails");
  assert.equal(requestOptions.headers.Authorization, "Bearer test-key");
  assert.equal(requestOptions.headers["Idempotency-Key"], notificationId);
  assert.deepEqual(JSON.parse(requestOptions.body), {
    from: "Grihzo <no-reply@example.com>",
    to: "seller@example.com",
    subject: "New property enquiry",
    text: "A new enquiry was submitted.",
  });
});

test("surfaces provider and configuration failures", async () => {
  const sender = createResendEmailSender(
    { apiKey: "test-key", from: "no-reply@example.com" },
    async () => new Response(null, { status: 503 }),
  );
  await assert.rejects(
    sender({
      to: "seller@example.com",
      subject: "New property enquiry",
      text: "A new enquiry was submitted.",
      idempotencyKey: notificationId,
    }),
    /status 503/,
  );

  const unconfiguredSender = createResendEmailSender({});
  await assert.rejects(
    unconfiguredSender({
      to: "seller@example.com",
      subject: "New property enquiry",
      text: "A new enquiry was submitted.",
      idempotencyKey: notificationId,
    }),
    /RESEND_API_KEY and EMAIL_FROM/,
  );
});
