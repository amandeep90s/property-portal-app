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
  goodsDraftIdSchema,
  goodsImageListResponseSchema,
  goodsImageParamsSchema,
  goodsImageUploadResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { type GoodsImageFile, GoodsImagesService, MAX_GOODS_IMAGE_BYTES } from "@/goods/goods-images.service.js";

@Controller("goods")
@ApiTags("Goods images")
export class GoodsImagesController {
  constructor(private readonly images: GoodsImagesService) {}

  @Post("drafts/:id/images")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: MAX_GOODS_IMAGE_BYTES, files: 1, fields: 0, parts: 2 } }),
  )
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Upload a photo to an owned goods draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary" } } },
  })
  @ApiZodResponse(goodsImageUploadResponseSchema, 201)
  upload(
    @CurrentUser() user: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
    @UploadedFile() file: GoodsImageFile | undefined,
  ) {
    return this.images.upload(user.userId, params.id, file);
  }

  @Get("drafts/:id/images")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Read photos from an owned goods draft" })
  @ApiAccessAuth()
  @ApiZodResponse(goodsImageListResponseSchema)
  draft(@CurrentUser() user: AuthPrincipal, @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string }) {
    return this.images.draft(user.userId, params.id);
  }

  @Delete("drafts/:id/images/:imageId")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsImageParamsSchema)) params: { id: string; imageId: string },
  ) {
    return this.images.remove(user.userId, params.id, params.imageId);
  }

  @Post("drafts/:id/images/:imageId/cover")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiNoContentResponse()
  cover(
    @CurrentUser() user: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsImageParamsSchema)) params: { id: string; imageId: string },
  ) {
    return this.images.cover(user.userId, params.id, params.imageId);
  }

  @Get(":id/images")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Read photos for an eligible published goods listing" })
  @ApiZodResponse(goodsImageListResponseSchema)
  public(@Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string }) {
    return this.images.public(params.id);
  }
}
