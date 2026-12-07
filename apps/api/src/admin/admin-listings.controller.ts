import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminListingDecisionResponseSchema,
  adminListingIdSchema,
  adminListingQueueQuerySchema,
  adminListingQueueResponseSchema,
  adminListingRejectSchema,
  adminListingReviewResponseSchema,
  listingImageListResponseSchema,
  type AdminListingId,
  type AdminListingQueueQuery,
  type AdminListingReject,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ListingPublicationService } from "@/listings/listing-publication.service.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";

@Controller("admin/listings")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin listings")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An administrator MFA session and applicable LISTING_MODERATION grant are required.",
})
export class AdminListingsController {
  constructor(
    private readonly publication: ListingPublicationService,
    private readonly images: ListingImagesService,
  ) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List listings in the moderation queue" })
  @ApiAccessAuth()
  @ApiZodResponse(adminListingQueueResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminListingQueueQuerySchema) query: AdminListingQueueQuery,
  ) {
    return this.publication.listQueue(principal, query);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get listing details for an authorized moderation review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingReviewResponseSchema)
  @ApiNotFoundResponse({ description: "Listing not found or unavailable for review." })
  findForReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminListingIdSchema)) params: AdminListingId,
  ) {
    return this.publication.findForReview(principal, params.id);
  }

  @Get(":id/images")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get images for an authorized listing review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingImageListResponseSchema)
  imagesForReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminListingIdSchema)) params: AdminListingId,
  ) {
    return this.images.review(principal, params.id);
  }

  @Post(":id/start-review")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Start reviewing a listing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Listing not found or not available for review." })
  startReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminListingIdSchema)) params: AdminListingId,
  ) {
    return this.publication.startReview(principal, params.id);
  }

  @Post(":id/approve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Approve and publish a listing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingDecisionResponseSchema)
  @ApiNotFoundResponse({
    description: "Listing not found or publication requirements are no longer met.",
  })
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminListingIdSchema)) params: AdminListingId,
  ) {
    return this.publication.approve(principal, params.id);
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Reject a listing under review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Listing not found or not available for review." })
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminListingIdSchema)) params: AdminListingId,
    @ApiValidatedBody(adminListingRejectSchema) body: AdminListingReject,
  ) {
    return this.publication.reject(principal, params.id, body.reason);
  }
}
