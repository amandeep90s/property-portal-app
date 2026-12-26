import { Controller, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  goodsDraftIdSchema,
  type GoodsEnquiryCreateInput,
  goodsEnquiryCreateResponseSchema,
  goodsEnquiryCreateSchema,
  sellerEnquiryIdSchema,
  sellerGoodsEnquiryListResponseSchema,
  type SellerGoodsEnquiryQuery,
  sellerGoodsEnquiryQuerySchema,
  type SellerGoodsEnquiryStatusInput,
  sellerGoodsEnquiryStatusInputSchema,
  sellerGoodsEnquiryStatusResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthenticatedRequest, AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { GoodsEnquiriesRepository } from "@/goods/goods-enquiries.repository.js";

@Controller()
@ApiTags("Goods enquiries")
export class GoodsEnquiriesController {
  constructor(private readonly enquiries: GoodsEnquiriesRepository) {}

  @Post("goods/:id/enquiries")
  @UseGuards(ThrottlerGuard, OptionalAccessTokenGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Submit a consented goods enquiry and reveal the seller's verified phone" })
  @ApiZodResponse(goodsEnquiryCreateResponseSchema, HttpStatus.CREATED)
  create(
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
    @ApiValidatedBody(goodsEnquiryCreateSchema) body: GoodsEnquiryCreateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.enquiries.create(params.id, body, request.authPrincipal?.userId);
  }

  @Get("seller/goods-enquiries")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List goods enquiries owned by the current seller" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerGoodsEnquiryListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerGoodsEnquiryQuerySchema) query: SellerGoodsEnquiryQuery,
  ) {
    return this.enquiries.listForSeller(principal.userId, query);
  }

  @Patch("seller/goods-enquiries/:id/status")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update the response status of an owned goods enquiry" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerGoodsEnquiryStatusResponseSchema)
  updateStatus(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(sellerEnquiryIdSchema)) params: { id: string },
    @ApiValidatedBody(sellerGoodsEnquiryStatusInputSchema) body: SellerGoodsEnquiryStatusInput,
  ) {
    return this.enquiries.updateStatus(principal.userId, params.id, body);
  }
}
