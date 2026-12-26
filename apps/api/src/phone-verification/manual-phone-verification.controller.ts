import { Controller, Get, Header, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  phoneVerificationCancelResponseSchema,
  type PhoneVerificationHistoryQuery,
  phoneVerificationHistoryQuerySchema,
  phoneVerificationHistoryResponseSchema,
  phoneVerificationStatusResponseSchema,
  type SubmitManualPhoneVerification,
  submitManualPhoneVerificationSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ManualPhoneVerificationService } from "@/phone-verification/manual-phone-verification.service.js";

@Controller("phone-verification")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Phone Verification")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
export class ManualPhoneVerificationController {
  constructor(private readonly phoneVerification: ManualPhoneVerificationService) {}

  @Post("submit")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Submit or update a mobile number for manual verification",
    description:
      "Normalizes and validates an Indian mobile number and creates a pending manual verification request. Changing a previously verified number invalidates the prior verification.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(phoneVerificationStatusResponseSchema, HttpStatus.CREATED, "Phone verification request submitted.")
  @ApiBadRequestResponse({ description: "Invalid Indian mobile number." })
  @ApiConflictResponse({ description: "Pending request already exists or number is already verified." })
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(submitManualPhoneVerificationSchema) body: SubmitManualPhoneVerification,
  ) {
    return this.phoneVerification.submit(principal.userId, body);
  }

  @Get("status")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get current user's phone verification status",
  })
  @ApiAccessAuth()
  @ApiZodResponse(phoneVerificationStatusResponseSchema)
  getStatus(@CurrentUser() principal: AuthPrincipal) {
    return this.phoneVerification.getStatus(principal.userId);
  }

  @Get("history")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get current user's phone verification history",
  })
  @ApiAccessAuth()
  @ApiZodResponse(phoneVerificationHistoryResponseSchema)
  getHistory(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(phoneVerificationHistoryQuerySchema) query: PhoneVerificationHistoryQuery,
  ) {
    return this.phoneVerification.getHistory(principal.userId, query);
  }

  @Post("cancel")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Cancel active pending phone verification request",
  })
  @ApiAccessAuth()
  @ApiZodResponse(phoneVerificationCancelResponseSchema)
  @ApiNotFoundResponse({ description: "No pending phone verification request found." })
  cancel(@CurrentUser() principal: AuthPrincipal) {
    return this.phoneVerification.cancelPending(principal.userId);
  }
}
