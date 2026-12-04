import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  MessageResponse,
  PhoneVerificationRequest,
  PhoneVerificationRequestResponse,
} from "@repo/contracts";
import { randomInt, randomUUID } from "node:crypto";
import { phoneOtpKey } from "@/modules/auth/phone-otp.js";
import { PrismaPhoneVerificationRepository } from "@/modules/auth/repositories/prisma-phone-verification.repository.js";
import { WhatsappCloudService } from "@/modules/auth/providers/whatsapp-cloud.service.js";

@Injectable()
export class PhoneVerificationService {
  constructor(
    private readonly repository: PrismaPhoneVerificationRepository,
    private readonly whatsapp: WhatsappCloudService,
    private readonly config: ConfigService,
  ) {}

  async requestCode(
    userId: string,
    input: PhoneVerificationRequest,
  ): Promise<PhoneVerificationRequestResponse> {
    if (input.whatsappOptIn !== true) {
      throw new BadRequestException("WhatsApp verification opt-in is required");
    }
    const key = phoneOtpKey(this.config.get<string>("PHONE_OTP_HMAC_KEY"));
    this.whatsapp.assertConfigured();
    const requestId = randomUUID();
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const request = await this.repository.createRequest(userId, requestId, input.phone, code, key);
    try {
      await this.whatsapp.sendVerificationCode(input.phone, code);
    } catch (error: unknown) {
      await this.repository.failRequest(userId, requestId);
      throw error;
    }
    return { requestId, expiresAt: request.expiresAt.toISOString() };
  }

  async verifyCode(userId: string, requestId: string, code: string): Promise<MessageResponse> {
    const key = phoneOtpKey(this.config.get<string>("PHONE_OTP_HMAC_KEY"));
    const result = await this.repository.verifyRequest(userId, requestId, code, key);
    if (result !== "verified") {
      throw new UnauthorizedException("Verification code is invalid or expired");
    }
    return { message: "Phone number verified" };
  }
}
