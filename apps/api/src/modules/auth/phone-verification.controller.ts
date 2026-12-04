import { Controller, Header, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  phoneVerificationConfirmSchema,
  phoneVerificationRequestSchema,
  phoneVerificationRequestResponseSchema,
  type PhoneVerificationConfirm,
  type PhoneVerificationRequest,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { PhoneVerificationService } from "@/modules/auth/services/phone-verification.service.js";
import { ApiAccessAuth, ApiValidatedBody, ApiZodResponse } from "@/openapi/schema-decorators.js";

@Controller("auth/otp")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Authentication")
export class PhoneVerificationController {
  constructor(private readonly verification: PhoneVerificationService) {}

  @Post("request")
  @ApiOperation({
    summary: "Request phone verification",
    description:
      "Sends a verification code to the supplied phone through WhatsApp. Requires explicit WhatsApp opt-in.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(
    phoneVerificationRequestResponseSchema,
    HttpStatus.ACCEPTED,
    "Verification request created; sends the code through WhatsApp.",
  )
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  requestCode(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(phoneVerificationRequestSchema) body: PhoneVerificationRequest,
  ) {
    return this.verification.requestCode(principal.userId, body);
  }

  @Post("verify")
  @ApiOperation({
    summary: "Verify a phone number",
    description: "Confirms the six-digit code for a pending phone verification request.",
  })
  @ApiAccessAuth()
  @ApiOkResponse({ description: "Phone number verified." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  verifyCode(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(phoneVerificationConfirmSchema) body: PhoneVerificationConfirm,
  ) {
    return this.verification.verifyCode(principal.userId, body.requestId, body.code);
  }
}
