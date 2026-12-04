import { Controller, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import {
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  activateCapabilitySchema,
  capabilitiesResponseSchema,
  createProfileSchema,
  profileResponseSchema,
  updateProfileSchema,
  type CapabilityInput,
  type CreateProfileInput,
  type UpdateProfileInput,
} from "@repo/contracts";
import { ApiAccessAuth, ApiValidatedBody, ApiZodResponse } from "@/openapi/schema-decorators.js";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ProfilesService } from "@/modules/profiles/services/profiles.service.js";

@Controller("profiles")
@ApiTags("Profiles")
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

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
  @ApiOperation({ summary: "Get a public profile by username" })
  @ApiParam({ name: "username", description: "Profile username." })
  @ApiZodResponse(profileResponseSchema)
  @ApiNotFoundResponse({ description: "Profile not found." })
  getByUsername(@Param("username") username: string) {
    return this.profilesService.getByUsername(username);
  }

  @Put("me")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Create or replace the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(profileResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  createOrReplace(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(createProfileSchema) body: CreateProfileInput,
  ) {
    return this.profilesService.createOrReplace(user.userId, body);
  }

  @Patch("me")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Update fields on the current user's profile" })
  @ApiAccessAuth()
  @ApiZodResponse(profileResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  updateMine(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(updateProfileSchema) body: UpdateProfileInput,
  ) {
    return this.profilesService.updateMine(user.userId, body);
  }

  @Post("me/capabilities")
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: "Activate a profile capability" })
  @ApiAccessAuth()
  @ApiZodResponse(capabilitiesResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  activateCapability(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(activateCapabilitySchema) body: CapabilityInput,
  ) {
    return this.profilesService.activateCapability(user.userId, body);
  }
}
