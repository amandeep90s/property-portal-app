import { Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type SavedSearchCreateInput,
  savedSearchCreateSchema,
  savedSearchIdSchema,
  type SavedSearchListQuery,
  savedSearchListQuerySchema,
  savedSearchListResponseSchema,
  savedSearchResponseSchema,
  type SavedSearchUpdateInput,
  savedSearchUpdateSchema,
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
import { SavedSearchesService } from "@/listings/saved-searches.service.js";

@Controller("saved-searches")
@ApiTags("Saved searches")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class SavedSearchesController {
  constructor(private readonly savedSearches: SavedSearchesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current user's saved searches" })
  @ApiAccessAuth()
  @ApiZodResponse(savedSearchListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(savedSearchListQuerySchema) query: SavedSearchListQuery,
  ) {
    return this.savedSearches.list(principal.userId, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Save a public listing search",
    description: "Alert delivery is opt-in. New searches default to OFF; DAILY and WEEKLY send email digests.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(savedSearchResponseSchema, HttpStatus.CREATED)
  @ApiBadRequestResponse({ description: "Search criteria or alert frequency are invalid." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  create(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(savedSearchCreateSchema) body: SavedSearchCreateInput,
  ) {
    return this.savedSearches.create(principal.userId, body);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Update criteria and/or alert frequency for an owned saved search",
    description:
      "Alert frequency may be OFF, DAILY or WEEKLY. Changing criteria or frequency restarts its digest interval.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(savedSearchResponseSchema)
  @ApiBadRequestResponse({ description: "Search criteria or alert frequency are invalid." })
  @ApiNotFoundResponse({ description: "Saved search not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(savedSearchIdSchema)) params: { id: string },
    @ApiValidatedBody(savedSearchUpdateSchema) body: SavedSearchUpdateInput,
  ) {
    return this.savedSearches.update(principal.userId, params.id, body);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Delete an owned saved search" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Saved search removed, if it existed." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(savedSearchIdSchema)) params: { id: string },
  ): Promise<void> {
    await this.savedSearches.remove(principal.userId, params.id);
  }
}
