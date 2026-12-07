export interface EnquiryNotificationEmail {
  to: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}

export type EnquiryNotificationEmailSender = (
  email: EnquiryNotificationEmail,
) => Promise<void>;

export interface ResendEmailConfig {
  apiKey?: string;
  from?: string;
}

export function createResendEmailSender(
  config: ResendEmailConfig,
  request: typeof fetch = fetch,
): EnquiryNotificationEmailSender {
  return async ({ to, subject, text, idempotencyKey }) => {
    if (!config.apiKey || !config.from) {
      throw new Error(
        "Resend email delivery requires RESEND_API_KEY and EMAIL_FROM",
      );
    }

    const response = await request("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({ from: config.from, to, subject, text }),
    });

    if (!response.ok) {
      throw new Error(
        `Resend email delivery failed with status ${response.status}`,
      );
    }
  };
}
