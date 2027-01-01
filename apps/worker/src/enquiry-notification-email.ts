export interface NotificationEmail {
  to: string;
  subject: string;
  text: string;
  html?: string;
  idempotencyKey: string;
}

export type NotificationEmailSender = (email: NotificationEmail) => Promise<void>;

export type EnquiryNotificationEmail = NotificationEmail;
export type EnquiryNotificationEmailSender = NotificationEmailSender;

export interface ResendEmailConfig {
  apiKey?: string;
  from?: string;
}

export function createResendEmailSender(
  config: ResendEmailConfig,
  request: typeof fetch = fetch,
): NotificationEmailSender {
  return async ({ to, subject, text, html, idempotencyKey }) => {
    if (!config.apiKey || !config.from) {
      throw new Error("Resend email delivery requires RESEND_API_KEY and EMAIL_FROM");
    }

    const response = await request("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: config.from, to, subject, text, ...(html ? { html } : {}) }),
    });

    if (!response.ok) {
      throw new Error(`Resend email delivery failed with status ${response.status}`);
    }
  };
}
