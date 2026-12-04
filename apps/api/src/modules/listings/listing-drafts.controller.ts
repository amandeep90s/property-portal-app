import { Controller, Get, Header, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import {
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  listingDraftIdSchema,
  listingDraftInputSchema,
  listingDraftListQuerySchema,
  listingDraftListResponseSchema,
  listingDraftPatchSchema,
  listingDraftResponseSchema,
  type ListingDraftId,
  type ListingDraftInput,
  type ListingDraftListQuery,
  type ListingDraftPatch,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/openapi/schema-decorators.js";
import { ListingDraftsService } from "@/modules/listings/services/listing-drafts.service.js";

@Controller("listings/drafts")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Listing drafts")
export class ListingDraftsController {
  constructor(private readonly drafts: ListingDraftsService) {}

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Create a listing draft" })
  @ApiAccessAuth()
  @ApiZodResponse(listingDraftResponseSchema, 201, "Listing draft created.")
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  create(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(listingDraftInputSchema) body: ListingDraftInput,
  ) {
    return this.drafts.create(principal.userId, body);
  }

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current user's listing drafts" })
  @ApiAccessAuth()
  @ApiZodResponse(listingDraftListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(listingDraftListQuerySchema) query: ListingDraftListQuery,
  ) {
    return this.drafts.list(principal.userId, query);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get a listing draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingDraftResponseSchema)
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  find(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.drafts.find(principal.userId, params.id);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update a listing draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingDraftResponseSchema)
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
    @ApiValidatedBody(listingDraftPatchSchema) body: ListingDraftPatch,
  ) {
    return this.drafts.update(principal.userId, params.id, body);
  }
}
