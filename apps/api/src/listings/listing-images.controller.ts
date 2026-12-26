import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiNoContentResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type ListingDraftId,
  listingDraftIdSchema,
  listingImageListResponseSchema,
  type ListingImageParams,
  listingImageParamsSchema,
  listingImageUploadResponseSchema,
  publicListingSlugSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import {
  type ListingImageFile,
  ListingImagesService,
  MAX_LISTING_IMAGE_BYTES,
} from "@/listings/listing-images.service.js";

@Controller("listings")
@ApiTags("Listing images")
export class ListingImagesController {
  constructor(private readonly images: ListingImagesService) {}

  @Post("drafts/:id/images")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_LISTING_IMAGE_BYTES, files: 1, fields: 0, parts: 2 },
    }),
  )
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Upload an image to an owned listing draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiZodResponse(listingImageUploadResponseSchema, 201)
  upload(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
    @UploadedFile() file: ListingImageFile | undefined,
  ) {
    return this.images.upload(principal.userId, params.id, file);
  }

  @Get("drafts/:id/images")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get the current user's draft image gallery" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingImageListResponseSchema)
  draft(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.images.draft(principal.userId, params.id);
  }

  @Delete("drafts/:id/images/:imageId")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Delete an image from an owned listing draft" })
  @ApiAccessAuth()
  @ApiNoContentResponse()
  remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingImageParamsSchema)) params: ListingImageParams,
  ) {
    return this.images.remove(principal.userId, params.id, params.imageId);
  }

  @Post("drafts/:id/images/:imageId/cover")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Select the cover image of an owned listing draft" })
  @ApiAccessAuth()
  @ApiNoContentResponse()
  cover(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingImageParamsSchema)) params: ListingImageParams,
  ) {
    return this.images.cover(principal.userId, params.id, params.imageId);
  }

  @Get(":slug/images")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get the gallery of a published listing" })
  @ApiZodResponse(listingImageListResponseSchema)
  public(@Param("slug", new ZodValidationPipe(publicListingSlugSchema)) slug: string) {
    return this.images.public(slug);
  }
}
