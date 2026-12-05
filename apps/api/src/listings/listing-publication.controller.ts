import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  listingDraftIdSchema,
  publicListingListResponseSchema,
  publicListingQuerySchema,
  publicListingResponseSchema,
  publicListingSlugSchema,
  submitListingResponseSchema,
  type ListingDraftId,
  type PublicListingQuery,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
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
      "Requires a verified phone and identity, approved listing authority, at least one photo, and complete listing details.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(submitListingResponseSchema, HttpStatus.ACCEPTED)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.publication.submit(principal.userId, params.id);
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
