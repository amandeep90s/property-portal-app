import { Body, Controller, Get, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe.js";
import { AccessTokenGuard } from "../auth/access-token.guard.js";
import { CurrentUser } from "../auth/current-user.decorator.js";
import type { AuthPrincipal } from "../auth/auth.types.js";
import {
  activateCapabilitySchema,
  createProfileSchema,
  updateProfileSchema,
  type CapabilityInput,
  type CreateProfileInput,
  type UpdateProfileInput,
} from "./profile.schemas.js";
import { ProfilesService } from "./profiles.service.js";

@Controller("profiles")
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get("me")
  @UseGuards(AccessTokenGuard)
  getMine(@CurrentUser() user: AuthPrincipal) {
    return this.profilesService.getMine(user.userId);
  }

  @Get(":username")
  getByUsername(@Param("username") username: string) {
    return this.profilesService.getByUsername(username);
  }

  @Put("me")
  @UseGuards(AccessTokenGuard)
  createOrReplace(
    @CurrentUser() user: AuthPrincipal,
    @Body(new ZodValidationPipe(createProfileSchema)) body: CreateProfileInput,
  ) {
    return this.profilesService.createOrReplace(user.userId, body);
  }

  @Patch("me")
  @UseGuards(AccessTokenGuard)
  updateMine(
    @CurrentUser() user: AuthPrincipal,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.profilesService.updateMine(user.userId, body);
  }

  @Post("me/capabilities")
  @UseGuards(AccessTokenGuard)
  activateCapability(
    @CurrentUser() user: AuthPrincipal,
    @Body(new ZodValidationPipe(activateCapabilitySchema)) body: CapabilityInput,
  ) {
    return this.profilesService.activateCapability(user.userId, body);
  }
}
