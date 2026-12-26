import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiOperation, ApiTags, ApiTooManyRequestsResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type ContactMessage,
  contactMessageResponseSchema,
  contactMessageSchema,
  contactStatusSchema,
} from "@repo/contracts";
import { EmailService } from "@/auth/email.service.js";
import { ApiValidatedBody, ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("contact")
@ApiTags("Contact")
export class ContactController {
  constructor(
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  @Get("status")
  @UseGuards(ThrottlerGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Check whether contact delivery is available" })
  @ApiZodResponse(contactStatusSchema)
  status() {
    return { available: this.recipient() !== undefined && this.email.isConfigured() };
  }

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Send a contact message to the configured support inbox" })
  @ApiZodResponse(contactMessageResponseSchema, HttpStatus.OK)
  @ApiTooManyRequestsResponse({ description: "Too many contact messages from this client." })
  async create(@ApiValidatedBody(contactMessageSchema) input: ContactMessage) {
    const inbox = this.recipient();
    if (!inbox) {
      throw new ServiceUnavailableException("Contact form delivery is not configured");
    }
    await this.email.sendContactMessage(inbox, input);
    return { sent: true as const };
  }

  private recipient(): string | undefined {
    const inbox = this.config.get<string>("CONTACT_ADMIN_EMAIL")?.trim();
    const parsedInbox = contactMessageSchema.shape.email.safeParse(inbox);
    if (this.config.get<string>("CONTACT_FORM_ENABLED") !== "true" || !parsedInbox.success) {
      return undefined;
    }
    return parsedInbox.data;
  }
}
