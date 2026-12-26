import { Controller, Get, Header, Param } from "@nestjs/common";
import { ApiNotFoundResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";

import {
  type GoodsCategoryListResponse,
  goodsCategoryListResponseSchema,
  goodsCategorySchema,
  goodsDraftIdSchema,
  type GoodsPublicListQuery,
  goodsPublicListQuerySchema,
  goodsPublicListResponseSchema,
  goodsPublicResponseSchema,
} from "@repo/contracts";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { GoodsDiscoveryRepository } from "@/goods/goods-discovery.repository.js";

@Controller("goods")
@ApiTags("Goods")
export class GoodsController {
  constructor(private readonly goods: GoodsDiscoveryRepository) {}

  @Get("categories")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List supported goods categories" })
  @ApiZodResponse(goodsCategoryListResponseSchema)
  listCategories(): GoodsCategoryListResponse {
    return goodsCategorySchema.options.map((code) => ({ code, schemaVersion: 1 }));
  }

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Discover published goods listings" })
  @ApiZodResponse(goodsPublicListResponseSchema)
  list(@ApiValidatedQuery(goodsPublicListQuerySchema) query: GoodsPublicListQuery) {
    return this.goods.listPublic(query);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get a published goods listing" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(goodsPublicResponseSchema)
  @ApiNotFoundResponse({ description: "Goods listing not found or not published." })
  get(@Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string }) {
    return this.goods.getPublic(params.id);
  }
}
