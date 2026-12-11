import { Controller, Get, Header } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { goodsCategoryListResponseSchema, goodsCategorySchema, type GoodsCategoryListResponse } from "@repo/contracts";
import { ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("goods")
@ApiTags("Goods")
export class GoodsController {
  @Get("categories")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List supported goods categories" })
  @ApiZodResponse(goodsCategoryListResponseSchema)
  listCategories(): GoodsCategoryListResponse {
    return goodsCategorySchema.options.map((code) => ({ code, schemaVersion: 1 }));
  }
}
