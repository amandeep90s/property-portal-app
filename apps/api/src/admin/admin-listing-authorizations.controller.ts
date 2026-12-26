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
  adminListingAuthorizationDecisionResponseSchema,
  type AdminListingAuthorizationQueueQuery,
  adminListingAuthorizationQueueQuerySchema,
  adminListingAuthorizationQueueResponseSchema,
  type AdminListingAuthorizationReject,
  adminListingAuthorizationRejectSchema,
  listingAuthorizationDocumentAccessResponseSchema,
  listingAuthorizationDocumentListResponseSchema,
  type ListingAuthorizationId,
  listingAuthorizationIdSchema,
} from "@repo/contracts";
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
import { ListingAuthorizationsService } from "@/listings/listing-authorizations.service.js";

@Controller("admin/listing-authorizations")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin listing authority")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An administrator session and applicable LISTING_MODERATION grant are required.",
})
export class AdminListingAuthorizationsController {
  constructor(private readonly authorizations: ListingAuthorizationsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List listing-authority submissions in the review queue" })
  @ApiAccessAuth()
  @ApiZodResponse(adminListingAuthorizationQueueResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminListingAuthorizationQueueQuerySchema)
    query: AdminListingAuthorizationQueueQuery,
  ) {
    return this.authorizations.listQueue(principal, query);
  }

  @Get(":id/documents")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List private evidence for a scoped authority review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingAuthorizationDocumentListResponseSchema)
  @ApiNotFoundResponse({ description: "Listing authority not found or unavailable for review." })
  listDocuments(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
  ) {
    return this.authorizations.listDocumentsForReview(principal, params.id);
  }

  @Post(":id/documents/:documentId/access")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Create a temporary secure evidence access URL" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiParam({ name: "documentId", format: "uuid" })
  @ApiZodResponse(listingAuthorizationDocumentAccessResponseSchema)
  @ApiNotFoundResponse({ description: "Document not found or unavailable for review." })
  accessDocument(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
    @Param("documentId", new ZodValidationPipe(listingAuthorizationIdSchema.shape.id))
    documentId: string,
  ) {
    return this.authorizations.reviewUrl(principal, params.id, documentId);
  }

  @Post(":id/start-review")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Start reviewing listing-authority evidence" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingAuthorizationDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Listing authority not found or unavailable for review." })
  startReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
  ) {
    return this.authorizations.startReview(principal, params.id);
  }

  @Post(":id/approve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Approve listing-authority evidence" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingAuthorizationDecisionResponseSchema)
  @ApiNotFoundResponse({
    description: "Listing authority not found or approval requirements are unmet.",
  })
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
  ) {
    return this.authorizations.approve(principal, params.id);
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Reject listing-authority evidence with a reason" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminListingAuthorizationDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Listing authority not found or unavailable for review." })
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
    @ApiValidatedBody(adminListingAuthorizationRejectSchema) body: AdminListingAuthorizationReject,
  ) {
    return this.authorizations.reject(principal, params.id, body);
  }
}
