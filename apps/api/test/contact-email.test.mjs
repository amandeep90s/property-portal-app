import "reflect-metadata";

import { jest } from "@jest/globals";

import { contactMessageSchema } from "@repo/contracts";
import { adminLoginEmail } from "@/auth/admin-login-email.js";
import { ADMIN_LOGIN_CODE_TTL_MS } from "@/auth/auth.constants.js";
import { contactEmail } from "@/contact/contact-email.js";

const send = jest.fn();
jest.unstable_mockModule("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
const { EmailService } = await import("@/auth/email.service.js");
const { ContactController } = await import("@/contact/contact.controller.js");

test("admin code email includes the code, actual expiry and security guidance in both formats", () => {
  const { text, html } = adminLoginEmail("123456", ADMIN_LOGIN_CODE_TTL_MS / 60_000);
  for (const body of [text, html]) {
    expect(body).toContain("123456");
    expect(body).toContain("10 minutes");
    expect(body).toContain("used once");
    expect(body).toContain("Never share");
  }
});

test("contact email escapes user content while retaining plain text and line breaks", () => {
  const input = {
    name: '<img src=x onerror="alert(1)">',
    email: "sender@example.test",
    message: "Hello & welcome\n<script>alert('x')</script>",
  };
  const { text, html } = contactEmail(input);
  expect(text).toContain(input.message);
  expect(html).toContain("&lt;img");
  expect(html).toContain("Hello &amp; welcome<br>&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<img");
});

test("contact input rejects invalid and oversized values", () => {
  const input = { name: "Visitor", email: "visitor@example.test", message: "Hello" };
  expect(contactMessageSchema.safeParse(input).success).toBe(true);
  expect(contactMessageSchema.safeParse({ ...input, email: "invalid" }).success).toBe(false);
  expect(contactMessageSchema.safeParse({ ...input, name: "A\nB" }).success).toBe(false);
  expect(contactMessageSchema.safeParse({ ...input, message: "x".repeat(4001) }).success).toBe(false);
});

test("contact delivery uses the configured recipient and reply-to and reports provider failure", async () => {
  send.mockReset();
  send.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { message: "failed" } });
  const settings = { RESEND_API_KEY: "test-key", EMAIL_FROM: "sender@example.test" };
  const service = new EmailService({ get: (name) => settings[name] });
  const input = { name: "Visitor", email: "visitor@example.test", message: "Hello" };
  await service.sendContactMessage("admin@example.test", input);
  expect(send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: "admin@example.test",
      replyTo: input.email,
      subject: "New Grihzo contact message",
    }),
  );
  await expect(service.sendContactMessage("admin@example.test", input)).rejects.toThrow("Email could not be sent");
});

test("contact endpoint requires an enabled form and valid admin inbox", async () => {
  const sendContactMessage = jest.fn().mockResolvedValue(undefined);
  const isConfigured = jest.fn().mockReturnValue(true);
  const settings = { CONTACT_FORM_ENABLED: "false", CONTACT_ADMIN_EMAIL: "admin@example.test" };
  const controller = new ContactController({ sendContactMessage, isConfigured }, { get: (name) => settings[name] });
  const input = { name: "Visitor", email: "visitor@example.test", message: "Hello" };
  expect(controller.status()).toEqual({ available: false });
  await expect(controller.create(input)).rejects.toThrow("not configured");
  settings.CONTACT_FORM_ENABLED = "true";
  settings.CONTACT_ADMIN_EMAIL = "invalid";
  await expect(controller.create(input)).rejects.toThrow("not configured");
  expect(sendContactMessage).not.toHaveBeenCalled();
  settings.CONTACT_ADMIN_EMAIL = "admin@example.test";
  expect(controller.status()).toEqual({ available: true });
  isConfigured.mockReturnValueOnce(false);
  expect(controller.status()).toEqual({ available: false });
  await expect(controller.create(input)).resolves.toEqual({ sent: true });
  expect(sendContactMessage).toHaveBeenCalledWith("admin@example.test", input);
});
