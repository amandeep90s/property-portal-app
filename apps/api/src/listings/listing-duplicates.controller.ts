import { Controller, Get, Header, Param, Post, UseGuards } from "@nestjs/common";
import { ApiNotFoundResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type DuplicateAppealCreate,
  duplicateAppealCreateSchema,
  duplicateAppealResponseSchema,
  type DuplicateId,
  duplicateIdSchema,
  type DuplicatePageQuery,
  duplicatePageQuerySchema,
  duplicateSellerAppealListResponseSchema,
  duplicateSellerDecisionListResponseSchema,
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
import { ListingDuplicatesService } from "@/listings/listing-duplicates.service.js";

@Controller()
@UseGuards(AccessTokenGuard)
@ApiTags("Seller duplicate appeals")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
export class ListingDuplicatesController {
  constructor(private readonly duplicates: ListingDuplicatesService) {}

  @Get("seller/listing-duplicate-decisions")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the seller's duplicate decisions" })
  @ApiAccessAuth()
  @ApiZodResponse(duplicateSellerDecisionListResponseSchema)
  decisions(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(duplicatePageQuerySchema) query: DuplicatePageQuery,
  ) {
    return this.duplicates.sellerDecisions(principal, query);
  }

  @Post("listings/:id/duplicate-appeals")
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Appeal a duplicate decision on an owned listing" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateAppealResponseSchema, 201)
  @ApiNotFoundResponse({ description: "Decision not found or appeal unavailable." })
  createAppeal(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
    @ApiValidatedBody(duplicateAppealCreateSchema) input: DuplicateAppealCreate,
  ) {
    return this.duplicates.createAppeal(principal, params.id, input);
  }

  @Get("seller/listing-duplicate-appeals")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the seller's duplicate appeals" })
  @ApiAccessAuth()
  @ApiZodResponse(duplicateSellerAppealListResponseSchema)
  appeals(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(duplicatePageQuerySchema) query: DuplicatePageQuery,
  ) {
    return this.duplicates.sellerAppeals(principal, query);
  }
}
