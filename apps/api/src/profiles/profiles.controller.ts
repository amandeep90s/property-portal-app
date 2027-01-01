import { Controller, Delete, Get, Header, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  activateCapabilitySchema,
  capabilitiesResponseSchema,
  type CapabilityInput,
  type CreateProfileInput,
  createProfileSchema,
  profileResponseSchema,
  profileUsernameSchema,
  type PublicDealerDirectoryQuery,
  publicDealerDirectoryQuerySchema,
  publicDealerDirectoryResponseSchema,
  publicSellerListingListResponseSchema,
  type PublicSellerListingQuery,
  publicSellerListingQuerySchema,
  removeCapabilitySchema,
  type UpdateProfileInput,
  updateProfileSchema,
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
import { ProfilesService } from "@/profiles/profiles.service.js";

@Controller("profiles")
@ApiTags("Profiles")
export class ProfilesController {
  constructor(
    private readonly profilesService: ProfilesService,
    private readonly listings: ListingPublicationService,
  ) {}

  @Get("me")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Get the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(profileResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  getMine(@CurrentUser() user: AuthPrincipal) {
    return this.profilesService.getMine(user.userId);
  }

  @Get(":username")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({ summary: "Get a public profile by username" })
  @ApiParam({ name: "username", description: "Profile username." })
  @ApiZodResponse(profileResponseSchema)
  @ApiNotFoundResponse({ description: "Profile not found." })
  getByUsername(@Param("username", new ZodValidationPipe(profileUsernameSchema)) username: string) {
    return this.profilesService.getByUsername(username);
  }

  @Get(":username/listings")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List currently public properties for a seller profile" })
  @ApiParam({ name: "username", description: "Profile username." })
  @ApiZodResponse(publicSellerListingListResponseSchema)
  listPublicListings(
    @Param("username", new ZodValidationPipe(profileUsernameSchema)) username: string,
    @ApiValidatedQuery(publicSellerListingQuerySchema) query: PublicSellerListingQuery,
  ) {
    return this.listings.listPublicForSeller(username, query);
  }

  @Get()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Browse active public dealer profiles" })
  @ApiZodResponse(publicDealerDirectoryResponseSchema)
  listPublicDealers(@ApiValidatedQuery(publicDealerDirectoryQuerySchema) query: PublicDealerDirectoryQuery) {
    return this.profilesService.listPublicDealers(query);
  }

  @Put("me")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Create or replace the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(profileResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  createOrReplace(@CurrentUser() user: AuthPrincipal, @ApiValidatedBody(createProfileSchema) body: CreateProfileInput) {
    return this.profilesService.createOrReplace(user.userId, body);
  }

  @Patch("me")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Update fields on the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(profileResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  updateMine(@CurrentUser() user: AuthPrincipal, @ApiValidatedBody(updateProfileSchema) body: UpdateProfileInput) {
    return this.profilesService.updateMine(user.userId, body);
  }

  @Post("me/capabilities")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Activate a profile capability" })
  @ApiAccessAuth()
  @ApiZodResponse(capabilitiesResponseSchema, 201)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  activateCapability(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(activateCapabilitySchema) body: CapabilityInput,
  ) {
    return this.profilesService.activateCapability(user.userId, body);
  }

  @Delete("me/capabilities")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Remove a capability from the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(capabilitiesResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiConflictResponse({
    description: "Close or archive active content before removing the capability.",
  })
  removeCapability(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(removeCapabilitySchema) body: CapabilityInput,
  ) {
    return this.profilesService.removeCapability(user.userId, body);
  }
}
