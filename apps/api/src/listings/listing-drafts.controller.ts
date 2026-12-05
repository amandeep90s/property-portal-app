import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import {
  ApiNoContentResponse,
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
  listingDetailsPatchSchema,
  listingDetailsResponseSchema,
  type ListingDraftId,
  type ListingDraftInput,
  type ListingDraftListQuery,
  type ListingDraftPatch,
  type ListingDetailsPatch,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";

@Controller("listings/drafts")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Listing drafts")
export class ListingDraftsController {
  constructor(private readonly drafts: ListingDraftsService) {}

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a listing draft",
    description:
      "Price is a non-negative whole-INR string within the BIGINT range. Area is a positive decimal string with at most two fractional digits and must be paired with an area unit.",
  })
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
  @ApiOperation({
    summary: "Update a listing draft",
    description:
      "At least one field is required. The resulting area value and unit must both be present or both be null; price and area use decimal strings.",
  })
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

  @Delete(":id")
  @HttpCode(204)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Soft delete a listing draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiNoContentResponse({ description: "Listing draft deleted." })
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.drafts.remove(principal.userId, params.id);
  }

  @Get(":id/details")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get private listing draft details",
    description: "Returns null when no details have been saved.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingDetailsResponseSchema.nullable())
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  findDetails(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.drafts.findDetails(principal.userId, params.id);
  }

  @Patch(":id/details")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Update private listing draft details",
    description:
      "Supply at least one field. Amounts are non-negative whole-INR strings; availabilityDate uses YYYY-MM-DD. These details do not establish publication completeness.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingDetailsResponseSchema)
  @ApiNotFoundResponse({ description: "Draft not found or not owned by the current user." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  updateDetails(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
    @ApiValidatedBody(listingDetailsPatchSchema) body: ListingDetailsPatch,
  ) {
    return this.drafts.updateDetails(principal.userId, params.id, body);
  }
}
