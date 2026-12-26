import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import {
  adminPhoneVerificationDecisionResponseSchema,
  adminPhoneVerificationDetailResponseSchema,
  type AdminPhoneVerificationId,
  adminPhoneVerificationIdSchema,
  adminPhoneVerificationListResponseSchema,
  type AdminPhoneVerificationQuery,
  adminPhoneVerificationQuerySchema,
  type AdminPhoneVerificationReject,
  adminPhoneVerificationRejectSchema,
} from "@repo/contracts";
import { AdminPhoneVerificationsService } from "@/admin/admin-phone-verifications.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";

@Controller("admin/phone-verifications")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin phone verifications")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "Administrator session with global USER_SUPPORT permission is required." })
export class AdminPhoneVerificationsController {
  constructor(private readonly phoneVerifications: AdminPhoneVerificationsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List manual phone verification requests",
    description: "Requires global USER_SUPPORT permission.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminPhoneVerificationListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminPhoneVerificationQuerySchema) query: AdminPhoneVerificationQuery,
  ) {
    return this.phoneVerifications.list(principal, query);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get phone verification request details and history",
    description: "Requires global USER_SUPPORT permission.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminPhoneVerificationDetailResponseSchema)
  @ApiNotFoundResponse({ description: "Phone verification request not found." })
  getDetail(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminPhoneVerificationIdSchema)) params: AdminPhoneVerificationId,
  ) {
    return this.phoneVerifications.getDetail(principal, params.id);
  }

  @Post(":id/approve")
  @Header("Cache-Control", "no-store")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Approve a pending phone verification request",
    description: "Marks the user's submitted mobile number as verified and records the reviewing administrator.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminPhoneVerificationDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Phone verification request not found or not pending." })
  @ApiConflictResponse({ description: "Mobile number is already verified by another account." })
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminPhoneVerificationIdSchema)) params: AdminPhoneVerificationId,
  ) {
    return this.phoneVerifications.approve(principal, params.id);
  }

  @Post(":id/reject")
  @Header("Cache-Control", "no-store")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Reject a pending phone verification request",
    description: "Requires a rejection reason and records the reviewing administrator.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminPhoneVerificationDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Phone verification request not found or not pending." })
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminPhoneVerificationIdSchema)) params: AdminPhoneVerificationId,
    @ApiValidatedBody(adminPhoneVerificationRejectSchema) body: AdminPhoneVerificationReject,
  ) {
    return this.phoneVerifications.reject(principal, params.id, body.reason);
  }
}
