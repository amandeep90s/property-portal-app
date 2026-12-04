import { Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { z } from "zod";

const acceptedResponseSchema = z.object({
  messages: z.array(z.object({ id: z.string().min(1) })).min(1),
});

@Injectable()
export class WhatsappCloudService {
  private readonly logger = new Logger(WhatsappCloudService.name);

  constructor(private readonly config: ConfigService) {}

  assertConfigured(): void {
    this.settings();
  }

  async sendVerificationCode(phone: string, code: string): Promise<void> {
    const settings = this.settings();
    let response: Response;
    try {
      response = await fetch(
        `https://graph.facebook.com/${settings.version}/${settings.phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${settings.accessToken}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: phone.slice(1),
            type: "template",
            template: {
              name: settings.templateName,
              language: { code: settings.language },
              components: [
                { type: "body", parameters: [{ type: "text", text: code }] },
                {
                  type: "button",
                  sub_type: "url",
                  index: "0",
                  parameters: [{ type: "text", text: code }],
                },
              ],
            },
          }),
          redirect: "error",
          signal: AbortSignal.timeout(10_000),
        },
      );
    } catch {
      this.logger.warn("WhatsApp verification request could not be sent");
      throw new ServiceUnavailableException("WhatsApp verification delivery is unavailable");
    }

    if (!response.ok) {
      this.logger.warn(
        `WhatsApp verification provider rejected the request (HTTP ${response.status})`,
      );
      throw new ServiceUnavailableException("WhatsApp verification delivery is unavailable");
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      this.logger.warn("WhatsApp verification provider returned an invalid response");
      throw new ServiceUnavailableException("WhatsApp verification delivery is unavailable");
    }
    if (!acceptedResponseSchema.safeParse(body).success) {
      this.logger.warn("WhatsApp verification provider did not acknowledge the message");
      throw new ServiceUnavailableException("WhatsApp verification delivery is unavailable");
    }
  }

  private settings(): {
    accessToken: string;
    phoneNumberId: string;
    version: string;
    templateName: string;
    language: string;
  } {
    const accessToken = this.config.get<string>("WHATSAPP_ACCESS_TOKEN");
    const phoneNumberId = this.config.get<string>("WHATSAPP_PHONE_NUMBER_ID");
    const version = this.config.get<string>("WHATSAPP_GRAPH_API_VERSION");
    const templateName = this.config.get<string>("WHATSAPP_AUTH_TEMPLATE_NAME");
    const language = this.config.get<string>("WHATSAPP_AUTH_TEMPLATE_LANGUAGE");
    if (
      !accessToken?.trim() ||
      !phoneNumberId ||
      !/^\d+$/.test(phoneNumberId) ||
      !version ||
      !/^v\d{1,3}\.\d+$/.test(version) ||
      !templateName ||
      !/^[a-z0-9_]{1,512}$/.test(templateName) ||
      !language ||
      !/^[A-Za-z]{2,3}(?:_[A-Za-z]{2,4})?$/.test(language)
    ) {
      throw new ServiceUnavailableException("WhatsApp verification is not configured");
    }
    return { accessToken, phoneNumberId, version, templateName, language };
  }
}
