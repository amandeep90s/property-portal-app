import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";

import {
  goodsDraftIdSchema,
  sellerGoodsReturnToDraftResponseSchema,
  sellerGoodsReviewListResponseSchema,
  type SellerGoodsReviewQuery,
  sellerGoodsReviewQuerySchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { GoodsDraftsRepository } from "@/goods/goods-drafts.repository.js";

@Controller("seller/goods/reviews")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Seller goods reviews")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An owner or dealer capability is required." })
export class SellerGoodsReviewsController {
  constructor(private readonly drafts: GoodsDraftsRepository) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the seller's submitted goods and moderation outcomes" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerGoodsReviewListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerGoodsReviewQuerySchema) query: SellerGoodsReviewQuery,
  ) {
    return this.drafts.listReviews(principal.userId, query.page, query.pageSize);
  }

  @Post(":id/return-to-draft")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Return an owned rejected goods listing to draft for editing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(sellerGoodsReturnToDraftResponseSchema)
  returnToDraft(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
  ) {
    return this.drafts.returnRejectedToDraft(principal.userId, params.id);
  }
}
