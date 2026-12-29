import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";

import type { ContactMessage } from "@repo/contracts";
import { LOGIN_CODE_TTL_MS } from "@/auth/auth.constants.js";
import { loginCodeEmail } from "@/auth/login-code-email.js";
import { verificationEmail } from "@/auth/verification-email.js";
import { contactEmail } from "@/contact/contact-email.js";

@Injectable()
export class EmailService {
  constructor(private readonly config: ConfigService) {}

  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }
  }

  isConfigured(): boolean {
    return !!this.configuredValues();
  }

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const url = this.actionUrl("/verify-email", token);
    const { text, html } = verificationEmail(url);
    await this.send(to, "Verify your Property Portal email", text, html);
  }

  async sendPasswordResetEmail(to: string, token: string): Promise<void> {
    const url = this.actionUrl("/reset-password", token);
    await this.send(
      to,
      "Reset your Property Portal password",
      `Reset your password: ${url}`,
      `<p>Reset your password</p><p><a href="${url}">Reset your password</a></p>`,
    );
  }

  async sendAdminLoginCode(to: string, code: string): Promise<void> {
    await this.sendLoginCode(to, code);
  }

  async sendLoginCode(to: string, code: string): Promise<void> {
    const { text, html } = loginCodeEmail(code, LOGIN_CODE_TTL_MS / 60_000);
    await this.send(to, "Your Grihzo sign-in code", text, html);
  }

  async sendContactMessage(to: string, input: ContactMessage): Promise<void> {
    const { text, html } = contactEmail(input);
    await this.send(to, "New Grihzo contact message", text, html, input.email);
  }

  private configuredValues(): { apiKey: string; from: string } | undefined {
    const apiKey = this.config.get<string>("RESEND_API_KEY");
    const from = this.config.get<string>("EMAIL_FROM");
    return apiKey && from ? { apiKey, from } : undefined;
  }

  private actionUrl(path: string, token: string): string {
    const origin = this.config.get<string>("WEB_ORIGIN") ?? "http://localhost:3000";
    const url = new URL(path, origin);
    // Keep one-time tokens in the fragment so they never reach server logs,
    // caches, or third-party referrers.
    url.hash = new URLSearchParams({ token }).toString();
    return url.toString();
  }

  private async send(to: string, subject: string, text: string, html: string, replyTo?: string): Promise<void> {
    const values = this.configuredValues();
    if (!values) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }

    const { error } = await new Resend(values.apiKey).emails.send({
      from: values.from,
      to,
      subject,
      text,
      html,
      ...(replyTo ? { replyTo } : {}),
    });

    if (error) {
      throw new ServiceUnavailableException("Email could not be sent");
    }
  }
}
