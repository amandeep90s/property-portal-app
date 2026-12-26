import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type ListingAuthorityAttestation,
  listingAuthorityAttestationSchema,
  type ListingDraftId,
  listingDraftIdSchema,
  type ListingLifecycleResponse,
  listingLifecycleResponseSchema,
  publicListingListResponseSchema,
  type PublicListingQuery,
  publicListingQuerySchema,
  publicListingResponseSchema,
  publicListingSlugSchema,
  type SellerListingListQuery,
  sellerListingListQuerySchema,
  type SellerListingListResponse,
  sellerListingListResponseSchema,
  submitListingResponseSchema,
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
import { ListingPublicationService } from "@/listings/listing-publication.service.js";

@Controller("listings")
@ApiTags("Listings")
export class ListingPublicationController {
  constructor(private readonly publication: ListingPublicationService) {}

  @Post("drafts/:id/submit")
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Submit a listing draft for moderation",
    description:
      "Requires a verified phone and identity, a seller declaration that they are the owner or have owner permission to advertise the property, at least one photo, and complete listing details.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(submitListingResponseSchema, HttpStatus.ACCEPTED)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
    @ApiValidatedBody(listingAuthorityAttestationSchema) body: ListingAuthorityAttestation,
  ) {
    return this.publication.submit(principal.userId, params.id, body);
  }

  @Post(":id/renew")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Renew an expired listing",
    description: "Returns the expired listing to DRAFT so the seller can review it and submit it for moderation again.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not expired and cannot be renewed." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  renew(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.renew(principal.userId, params.id);
  }

  @Post(":id/mark-sold")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Mark a published sale listing as sold" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not an active sale listing." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  markSold(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.markSold(principal.userId, params.id);
  }

  @Post(":id/mark-rented")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Mark a published rental or PG listing as rented" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not an active rental or PG listing." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  markRented(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.markRented(principal.userId, params.id);
  }

  @Post(":id/mark-leased")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Mark a published lease listing as leased" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not an active lease listing." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  markLeased(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.markLeased(principal.userId, params.id);
  }

  @Post(":id/pause")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Pause a published listing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not currently published." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  pause(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.pause(principal.userId, params.id);
  }

  @Post(":id/confirm-availability")
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Confirm listing availability",
    description: "Updates the availability confirmation timestamp and resumes a paused listing.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingLifecycleResponseSchema, HttpStatus.OK)
  @ApiBadRequestResponse({ description: "The listing is not active or has expired." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Listing not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  confirmAvailability(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ): Promise<ListingLifecycleResponse> {
    return this.publication.confirmAvailability(principal.userId, params.id);
  }

  @Get("seller/mine")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current seller's listings and lifecycle state" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerListingListResponseSchema)
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  listSeller(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerListingListQuerySchema) query: SellerListingListQuery,
  ): Promise<SellerListingListResponse> {
    return this.publication.listSellerListings(principal.userId, query);
  }

  @Get()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({
    summary: "Search published listings",
    description: "Returns only currently published listings and omits private addresses and seller details.",
  })
  @ApiZodResponse(publicListingListResponseSchema)
  list(@ApiValidatedQuery(publicListingQuerySchema) query: PublicListingQuery) {
    return this.publication.listPublic(query);
  }

  @Get(":slug")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: "Get a published listing by slug" })
  @ApiParam({ name: "slug", description: "Stable public listing slug." })
  @ApiZodResponse(publicListingResponseSchema)
  find(@Param("slug", new ZodValidationPipe(publicListingSlugSchema)) slug: string) {
    return this.publication.findPublic(slug);
  }
}
