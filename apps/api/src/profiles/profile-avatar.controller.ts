import { Controller, Delete, Get, Header, Param, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import { profileAvatarResponseSchema, profileUsernameSchema } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { MAX_AVATAR_BYTES, ProfileAvatarService } from "@/profiles/profile-avatar.service.js";

@Controller("profiles/me/avatar")
@ApiTags("Profile avatar")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class ProfileAvatarController {
  constructor(private readonly avatars: ProfileAvatarService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiAccessAuth()
  @ApiOperation({ summary: "Get the current seller's avatar" })
  @ApiZodResponse(profileAvatarResponseSchema)
  get(@CurrentUser() user: AuthPrincipal) {
    return this.avatars.get(user.userId);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiAccessAuth()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_AVATAR_BYTES, files: 1, fields: 0, parts: 2 },
    }),
  )
  @ApiOperation({ summary: "Upload or replace the current seller's avatar" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiZodResponse(profileAvatarResponseSchema, 201)
  upload(
    @CurrentUser() user: AuthPrincipal,
    @UploadedFile() file: { buffer: Buffer; size: number; mimetype: string } | undefined,
  ) {
    return this.avatars.upload(user.userId, file);
  }

  @Delete()
  @Header("Cache-Control", "no-store")
  @ApiAccessAuth()
  @ApiOperation({ summary: "Remove the current seller's avatar" })
  @ApiZodResponse(profileAvatarResponseSchema)
  remove(@CurrentUser() user: AuthPrincipal) {
    return this.avatars.remove(user.userId);
  }
}

@Controller("profiles")
@ApiTags("Profile avatar")
export class PublicProfileAvatarController {
  constructor(private readonly avatars: ProfileAvatarService) {}

  @Get(":username/avatar")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiZodResponse(profileAvatarResponseSchema)
  get(@Param("username", new ZodValidationPipe(profileUsernameSchema)) username: string) {
    return this.avatars.getPublic(username);
  }
}
