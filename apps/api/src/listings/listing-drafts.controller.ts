import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import {
  listingDraftIdSchema,
  listingDraftInputSchema,
  listingDraftListQuerySchema,
  listingDraftPatchSchema,
  type ListingDraftId,
  type ListingDraftInput,
  type ListingDraftListQuery,
  type ListingDraftPatch,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";

@Controller("listings/drafts")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class ListingDraftsController {
  constructor(private readonly drafts: ListingDraftsService) {}

  @Post()
  @Header("Cache-Control", "no-store")
  create(
    @CurrentUser() principal: AuthPrincipal,
    @Body(new ZodValidationPipe(listingDraftInputSchema)) body: ListingDraftInput,
  ) {
    return this.drafts.create(principal.userId, body);
  }

  @Get()
  @Header("Cache-Control", "no-store")
  list(
    @CurrentUser() principal: AuthPrincipal,
    @Query(new ZodValidationPipe(listingDraftListQuerySchema)) query: ListingDraftListQuery,
  ) {
    return this.drafts.list(principal.userId, query);
  }

  @Get(":id")
  @Header("Cache-Control", "no-store")
  find(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
  ) {
    return this.drafts.find(principal.userId, params.id);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingDraftIdSchema)) params: ListingDraftId,
    @Body(new ZodValidationPipe(listingDraftPatchSchema)) body: ListingDraftPatch,
  ) {
    return this.drafts.update(principal.userId, params.id, body);
  }
}
