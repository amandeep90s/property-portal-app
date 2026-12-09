import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Resend } from "resend";
import { verificationEmail } from "@/auth/verification-email.js";

@Injectable()
export class EmailService {
  constructor(private readonly config: ConfigService) {}

  assertConfigured(): void {
    if (!this.configuredValues()) {
      throw new ServiceUnavailableException("Email delivery is not configured");
    }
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

  private configuredValues(): { apiKey: string; from: string } | undefined {
    const apiKey = this.config.get<string>("RESEND_API_KEY");
    const from = this.config.get<string>("EMAIL_FROM");
    return apiKey && from ? { apiKey, from } : undefined;
  }

  private actionUrl(path: string, token: string): string {
    const origin = this.config.get<string>("WEB_ORIGIN") ?? "http://localhost:3000";
    const url = new URL(path, origin);
    url.searchParams.set("token", token);
    return url.toString();
  }

  private async send(to: string, subject: string, text: string, html: string): Promise<void> {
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
    });

    if (error) {
      throw new ServiceUnavailableException("Email could not be sent");
    }
  }
}
