import { Controller, Get, Header, HttpCode, HttpStatus, Post, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";

import {
  type AdminGoodsDuplicateDecision,
  adminGoodsDuplicateDecisionResponseSchema,
  adminGoodsDuplicateDecisionSchema,
  adminGoodsDuplicateListResponseSchema,
  type AdminGoodsDuplicateQuery,
  adminGoodsDuplicateQuerySchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { GoodsDuplicatesRepository } from "@/goods/goods-duplicates.repository.js";

@Controller("admin/goods-duplicates")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin goods duplicates")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin session and listing moderation grant are required." })
export class AdminGoodsDuplicatesController {
  constructor(private readonly duplicates: GoodsDuplicatesRepository) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List potential duplicate goods in the moderator's scope" })
  @ApiAccessAuth()
  @ApiZodResponse(adminGoodsDuplicateListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminGoodsDuplicateQuerySchema) query: AdminGoodsDuplicateQuery,
  ) {
    return this.duplicates.list(principal, query);
  }

  @Post("resolve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Record a human review of a potential goods duplicate" })
  @ApiAccessAuth()
  @ApiZodResponse(adminGoodsDuplicateDecisionResponseSchema)
  resolve(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(adminGoodsDuplicateDecisionSchema) input: AdminGoodsDuplicateDecision,
  ) {
    return this.duplicates.resolve(principal, input);
  }
}
