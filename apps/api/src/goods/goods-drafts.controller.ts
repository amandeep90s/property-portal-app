import { Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";

import {
  goodsDraftIdSchema,
  type GoodsDraftInput,
  goodsDraftInputSchema,
  type GoodsDraftListQuery,
  goodsDraftListQuerySchema,
  goodsDraftListResponseSchema,
  type GoodsDraftPatch,
  goodsDraftPatchSchema,
  goodsDraftResponseSchema,
  goodsSubmitResponseSchema,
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
import { GoodsDraftsRepository } from "@/goods/goods-drafts.repository.js";

@Controller("goods/drafts")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Goods drafts")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An owner or dealer capability is required." })
export class GoodsDraftsController {
  constructor(private readonly drafts: GoodsDraftsRepository) {}

  @Post(":id/submit")
  @HttpCode(HttpStatus.ACCEPTED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Submit a goods draft for human moderation",
    description: "Requires an active owner or dealer capability and a verified phone number.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(goodsSubmitResponseSchema, HttpStatus.ACCEPTED)
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
  ) {
    return this.drafts.submit(principal.userId, params.id);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Create a private goods draft" })
  @ApiAccessAuth()
  @ApiZodResponse(goodsDraftResponseSchema, 201)
  create(@CurrentUser() principal: AuthPrincipal, @ApiValidatedBody(goodsDraftInputSchema) body: GoodsDraftInput) {
    return this.drafts.create(principal.userId, body);
  }

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current seller's goods drafts" })
  @ApiAccessAuth()
  @ApiZodResponse(goodsDraftListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(goodsDraftListQuerySchema) query: GoodsDraftListQuery,
  ) {
    return this.drafts.list(principal.userId, query.page, query.pageSize);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get an owned goods draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(goodsDraftResponseSchema)
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current seller." })
  find(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
  ) {
    return this.drafts.find(principal.userId, params.id);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update an owned goods draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(goodsDraftResponseSchema)
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current seller." })
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
    @ApiValidatedBody(goodsDraftPatchSchema) body: GoodsDraftPatch,
  ) {
    return this.drafts.update(principal.userId, params.id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Soft delete an owned goods draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Goods draft deleted." })
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current seller." })
  remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(goodsDraftIdSchema)) params: { id: string },
  ) {
    return this.drafts.remove(principal.userId, params.id);
  }
}
