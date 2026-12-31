import { Controller, Delete, Get, Header, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import {
  type AdminTickerCampaignCreate,
  adminTickerCampaignCreateSchema,
  adminTickerCampaignListResponseSchema,
  type AdminTickerCampaignPatch,
  adminTickerCampaignPatchSchema,
  type AdminTickerCampaignQuery,
  adminTickerCampaignQuerySchema,
  adminTickerCampaignResponseSchema,
  tickerCampaignDeletedResponseSchema,
  type TickerCampaignId,
  tickerCampaignIdSchema,
} from "@repo/contracts";
import { AdminTickerCampaignsService } from "@/admin/admin-ticker-campaigns.service.js";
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

@Controller("admin/ticker-campaigns")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin ticker campaigns")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin session with global CONFIGURATION permission is required." })
export class AdminTickerCampaignsController {
  constructor(private readonly campaigns: AdminTickerCampaignsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List ticker campaigns" })
  @ApiAccessAuth()
  @ApiZodResponse(adminTickerCampaignListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminTickerCampaignQuerySchema) query: AdminTickerCampaignQuery,
  ) {
    return this.campaigns.list(principal, query);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Create a free ticker campaign" })
  @ApiAccessAuth()
  @ApiZodResponse(adminTickerCampaignResponseSchema, 201)
  create(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(adminTickerCampaignCreateSchema) body: AdminTickerCampaignCreate,
  ) {
    return this.campaigns.create(principal, body);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Edit or change a ticker campaign status" })
  @ApiAccessAuth()
  @ApiNotFoundResponse({ description: "Campaign not found or unavailable." })
  @ApiZodResponse(adminTickerCampaignResponseSchema)
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(tickerCampaignIdSchema)) params: TickerCampaignId,
    @ApiValidatedBody(adminTickerCampaignPatchSchema) body: AdminTickerCampaignPatch,
  ) {
    return this.campaigns.update(principal, params.id, body);
  }

  @Delete(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Delete a ticker campaign" })
  @ApiAccessAuth()
  @ApiNotFoundResponse({ description: "Campaign not found or unavailable." })
  @ApiZodResponse(tickerCampaignDeletedResponseSchema)
  delete(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(tickerCampaignIdSchema)) params: TickerCampaignId,
  ) {
    return this.campaigns.delete(principal, params.id);
  }
}
