import "reflect-metadata";

import { jest } from "@jest/globals";

import { EMAIL_TOKEN_TTL_MS } from "@/auth/auth.constants.js";
import { verificationEmail } from "@/auth/verification-email.js";

const send = jest.fn();
jest.unstable_mockModule("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
const { EmailService } = await import("@/auth/email.service.js");

test("verification email contains the action, expiry and safety guidance in both formats", () => {
  const url = "https://example.test/verify-email?token=abc&source=registration";
  const { text, html } = verificationEmail(url);
  const minutes = EMAIL_TOKEN_TTL_MS / (60 * 1000);

  expect(text).toContain(url);
  expect(text).toContain(`expires in ${minutes} minutes`);
  expect(text).toContain("you can ignore this email");
  expect(html).toContain(`href="${url.replaceAll("&", "&amp;")}"`);
  expect(html).toContain(`expires in ${minutes} minutes`);
  expect(html).toContain("Verify email address");
  expect(html).toContain("you can ignore this email");
});

test("verification email escapes the URL in HTML without changing its text fallback", () => {
  const url = `https://example.test/?value="><img src=x>&other='`;
  const { text, html } = verificationEmail(url);

  expect(text).toContain(url);
  expect(html).toContain("&quot;&gt;&lt;img src=x&gt;&amp;other=&#39;");
  expect(html).not.toContain("<img");
});

test("email service sends the verification template and leaves password reset unchanged", async () => {
  send.mockReset();
  send.mockResolvedValue({ error: null });
  const settings = {
    RESEND_API_KEY: "test-key",
    EMAIL_FROM: "test@example.test",
    WEB_ORIGIN: "https://example.test",
  };
  const email = new EmailService({ get: (name) => settings[name] });
  await email.sendVerificationEmail("user@example.test", "abc");
  const verification = send.mock.calls[0][0];
  expect(verification.subject).toBe("Verify your Property Portal email");
  expect(verification.text).toContain("https://example.test/verify-email?token=abc");
  expect(verification.html).toContain('href="https://example.test/verify-email?token=abc"');
  expect(verification.html).toContain("Verify email address");

  await email.sendPasswordResetEmail("user@example.test", "def");
  expect(send.mock.calls[1][0]).toMatchObject({
    subject: "Reset your Property Portal password",
    text: "Reset your password: https://example.test/reset-password?token=def",
    html: '<p>Reset your password</p><p><a href="https://example.test/reset-password?token=def">Reset your password</a></p>',
  });
});
