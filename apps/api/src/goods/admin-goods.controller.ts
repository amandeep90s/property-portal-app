import { Controller, Get, Header, Param, Patch, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import {
  type AdminGoodsDecision,
  adminGoodsDecisionResponseSchema,
  adminGoodsDecisionSchema,
  type AdminGoodsQuery,
  adminGoodsQuerySchema,
  adminGoodsQueueResponseSchema,
  goodsDraftIdSchema,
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
import { GoodsDiscoveryRepository } from "@/goods/goods-discovery.repository.js";

@Controller("admin/goods")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin goods")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin session and LISTING_MODERATION grant are required." })
export class AdminGoodsController {
  constructor(private readonly goods: GoodsDiscoveryRepository) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List goods listings pending moderation" })
  @ApiAccessAuth()
  @ApiZodResponse(adminGoodsQueueResponseSchema)
  list(@CurrentUser() principal: AuthPrincipal, @ApiValidatedQuery(adminGoodsQuerySchema) query: AdminGoodsQuery) {
    return this.goods.listForModeration(principal, query);
  }

  @Patch(":id/decision")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Publish or reject a goods listing under moderation" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminGoodsDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Goods listing not found or outside the moderator's scope." })
  decide(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
    @ApiValidatedBody(adminGoodsDecisionSchema) body: AdminGoodsDecision,
  ) {
    return this.goods.decide(principal, params.id, body);
  }
}
