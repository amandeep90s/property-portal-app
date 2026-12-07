import { Controller, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminReportListResponseSchema,
  adminReportQuerySchema,
  adminReportResolutionResponseSchema,
  adminReportResolutionSchema,
  adminReviewListResponseSchema,
  adminReviewQuerySchema,
  adminReviewStatusResponseSchema,
  adminReviewStatusSchema,
  moderationIdSchema,
  type AdminReportQuery,
  type AdminReportResolution,
  type AdminReviewQuery,
  type AdminReviewStatus,
  type ModerationId,
} from "@repo/contracts";
import { AdminModerationService } from "@/admin/admin-moderation.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";

@Controller("admin")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin moderation")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin MFA session is required." })
export class AdminModerationController {
  constructor(private readonly moderation: AdminModerationService) {}

  @Get("reviews")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List authorized reviews for moderation" })
  @ApiAccessAuth()
  @ApiZodResponse(adminReviewListResponseSchema)
  listReviews(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminReviewQuerySchema) query: AdminReviewQuery,
  ) {
    return this.moderation.listReviews(principal, query);
  }

  @Patch("reviews/:id/status")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Approve, reject or hide a review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminReviewStatusResponseSchema)
  @ApiNotFoundResponse({ description: "Review not found or status change unavailable." })
  changeReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(moderationIdSchema)) params: ModerationId,
    @ApiValidatedBody(adminReviewStatusSchema) input: AdminReviewStatus,
  ) {
    return this.moderation.changeReview(principal, params.id, input);
  }

  @Get("reports")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List authorized reports" })
  @ApiAccessAuth()
  @ApiZodResponse(adminReportListResponseSchema)
  listReports(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminReportQuerySchema) query: AdminReportQuery,
  ) {
    return this.moderation.listReports(principal, query);
  }

  @Post("reports/:id/resolve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Resolve or dismiss a report without changing its target" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminReportResolutionResponseSchema)
  @ApiNotFoundResponse({ description: "Report not found or resolution unavailable." })
  resolveReport(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(moderationIdSchema)) params: ModerationId,
    @ApiValidatedBody(adminReportResolutionSchema) input: AdminReportResolution,
  ) {
    return this.moderation.resolveReport(principal, params.id, input);
  }
}
