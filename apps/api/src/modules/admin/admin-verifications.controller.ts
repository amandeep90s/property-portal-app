import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminVerificationIdSchema,
  adminVerificationQueueQuerySchema,
  adminVerificationQueueResponseSchema,
  adminVerificationRejectSchema,
  adminVerificationDecisionResponseSchema,
  type AdminVerificationId,
  type AdminVerificationQueueQuery,
  type AdminVerificationReject,
} from "@repo/contracts";
import { AdminVerificationsService } from "@/modules/admin/services/admin-verifications.service.js";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/openapi/schema-decorators.js";

@Controller("admin/verifications")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin verifications")
export class AdminVerificationsController {
  constructor(private readonly verifications: AdminVerificationsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List verifications in the administrator review queue" })
  @ApiAccessAuth()
  @ApiZodResponse(adminVerificationQueueResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Administrator session or seller-verification permission is required.",
  })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminVerificationQueueQuerySchema)
    query: AdminVerificationQueueQuery,
  ) {
    return this.verifications.listQueue(principal, query);
  }

  @Post(":id/start-review")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Start reviewing a verification" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminVerificationDecisionResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Administrator session or seller-verification permission is required.",
  })
  @ApiNotFoundResponse({ description: "Verification not found." })
  startReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
  ) {
    return this.verifications.startReview(principal, params.id);
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reject a verification" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminVerificationDecisionResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Administrator session or seller-verification permission is required.",
  })
  @ApiNotFoundResponse({ description: "Verification not found." })
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
    @ApiValidatedBody(adminVerificationRejectSchema) body: AdminVerificationReject,
  ) {
    return this.verifications.reject(principal, params.id, body.reason);
  }

  @Post(":id/approve")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Approve a verification",
    description:
      "Approval is currently unavailable until evidence review and phone verification are implemented.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiServiceUnavailableResponse({ description: "Approval is not currently available." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "An active administrator MFA session is required." })
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) _params: AdminVerificationId,
  ) {
    return this.verifications.approve(principal);
  }
}
