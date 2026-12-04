import { Body, Controller, Header, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  phoneVerificationConfirmSchema,
  phoneVerificationRequestSchema,
  type PhoneVerificationConfirm,
  type PhoneVerificationRequest,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { PhoneVerificationService } from "@/auth/phone-verification.service.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";

@Controller("auth/otp")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class PhoneVerificationController {
  constructor(private readonly verification: PhoneVerificationService) {}

  @Post("request")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  requestCode(
    @CurrentUser() principal: AuthPrincipal,
    @Body(new ZodValidationPipe(phoneVerificationRequestSchema)) body: PhoneVerificationRequest,
  ) {
    return this.verification.requestCode(principal.userId, body);
  }

  @Post("verify")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  verifyCode(
    @CurrentUser() principal: AuthPrincipal,
    @Body(new ZodValidationPipe(phoneVerificationConfirmSchema)) body: PhoneVerificationConfirm,
  ) {
    return this.verification.verifyCode(principal.userId, body.requestId, body.code);
  }
}
