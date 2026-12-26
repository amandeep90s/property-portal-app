import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";

import {
  goodsDraftIdSchema,
  type SellerGoodsLifecycleAction,
  sellerGoodsLifecycleActionSchema,
  sellerGoodsLifecycleListResponseSchema,
  type SellerGoodsLifecycleQuery,
  sellerGoodsLifecycleQuerySchema,
  sellerGoodsLifecycleResponseSchema,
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
import { GoodsLifecycleRepository } from "@/goods/goods-lifecycle.repository.js";

@Controller("seller/goods/listings")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Seller goods lifecycle")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An owner or dealer capability is required." })
export class SellerGoodsLifecycleController {
  constructor(private readonly lifecycle: GoodsLifecycleRepository) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the seller's published, paused, expired and closed goods" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerGoodsLifecycleListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerGoodsLifecycleQuerySchema) query: SellerGoodsLifecycleQuery,
  ) {
    return this.lifecycle.list(principal.userId, query.page, query.pageSize);
  }

  @Post(":id/lifecycle")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Change the availability of an owned goods listing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(sellerGoodsLifecycleResponseSchema)
  transition(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
    @ApiValidatedBody(sellerGoodsLifecycleActionSchema) body: SellerGoodsLifecycleAction,
  ) {
    return this.lifecycle.transition(principal.userId, params.id, body);
  }
}
