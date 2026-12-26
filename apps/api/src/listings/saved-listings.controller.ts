import { Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  savedListingIdSchema,
  type SavedListingInput,
  savedListingInputSchema,
  type SavedListingListQuery,
  savedListingListQuerySchema,
  savedListingListResponseSchema,
  savedListingResponseSchema,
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
import { SavedListingsService } from "@/listings/saved-listings.service.js";

@Controller("saved-listings")
@ApiTags("Saved listings")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class SavedListingsController {
  constructor(private readonly savedListings: SavedListingsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current user's saved, publicly available listings" })
  @ApiAccessAuth()
  @ApiZodResponse(savedListingListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(savedListingListQuerySchema) query: SavedListingListQuery,
  ) {
    return this.savedListings.list(principal.userId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Save a currently public listing",
    description: "Saving a listing more than once is idempotent.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(savedListingResponseSchema, HttpStatus.CREATED)
  @ApiNotFoundResponse({ description: "Listing not found or not publicly available." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  save(@CurrentUser() principal: AuthPrincipal, @ApiValidatedBody(savedListingInputSchema) body: SavedListingInput) {
    return this.savedListings.save(principal.userId, body);
  }

  @Delete(":listingId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Remove a listing from the current user's saved listings" })
  @ApiAccessAuth()
  @ApiParam({ name: "listingId", format: "uuid" })
  @ApiNoContentResponse({ description: "Saved listing removed, if it existed." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(savedListingIdSchema)) params: { listingId: string },
  ): Promise<void> {
    await this.savedListings.remove(principal.userId, params.listingId);
  }
}
