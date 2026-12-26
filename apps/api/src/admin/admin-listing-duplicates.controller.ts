import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import {
  type DuplicateAppealDecision,
  duplicateAppealDecisionSchema,
  duplicateAppealListResponseSchema,
  type DuplicateAppealQuery,
  duplicateAppealQuerySchema,
  duplicateAppealResponseSchema,
  duplicateCandidateComparisonResponseSchema,
  type DuplicateCandidateDecision,
  duplicateCandidateDecisionResponseSchema,
  duplicateCandidateDecisionSchema,
  duplicateCandidateImagesResponseSchema,
  duplicateCandidateListResponseSchema,
  type DuplicateCandidateQuery,
  duplicateCandidateQuerySchema,
  type DuplicateId,
  duplicateIdSchema,
  duplicateListingReviewResponseSchema,
  type DuplicateStartReview,
  duplicateStartReviewSchema,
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

@Controller("admin")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin duplicate review")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin session is required." })
export class AdminListingDuplicatesController {
  constructor(private readonly duplicates: ListingDuplicatesService) {}

  @Get("listing-duplicate-candidates")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List authorized duplicate candidates" })
  @ApiAccessAuth()
  @ApiZodResponse(duplicateCandidateListResponseSchema)
  candidates(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(duplicateCandidateQuerySchema) query: DuplicateCandidateQuery,
  ) {
    return this.duplicates.candidates(principal, query);
  }

  @Get("listing-duplicate-candidates/:id/comparison")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Compare both listings in an authorized duplicate candidate" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateCandidateComparisonResponseSchema)
  @ApiNotFoundResponse({ description: "Candidate or listing is unavailable." })
  comparison(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
  ) {
    return this.duplicates.comparison(principal, params.id);
  }

  @Get("listing-duplicate-candidates/:id/images")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get images for both listings in an authorized duplicate candidate" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateCandidateImagesResponseSchema)
  @ApiNotFoundResponse({ description: "Candidate or listing is unavailable." })
  comparisonImages(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
  ) {
    return this.duplicates.comparisonImages(principal, params.id);
  }

  @Post("listing-duplicate-candidates/:id/start-review")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Return a published candidate listing to moderation" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateListingReviewResponseSchema)
  @ApiNotFoundResponse({ description: "Candidate or listing is unavailable." })
  startReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
    @ApiValidatedBody(duplicateStartReviewSchema) input: DuplicateStartReview,
  ) {
    return this.duplicates.startReview(principal, params.id, input);
  }

  @Post("listing-duplicate-candidates/:id/resolve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Resolve a duplicate candidate" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateCandidateDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Candidate or listing is unavailable." })
  resolveCandidate(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
    @ApiValidatedBody(duplicateCandidateDecisionSchema) input: DuplicateCandidateDecision,
  ) {
    return this.duplicates.resolveCandidate(principal, params.id, input);
  }

  @Get("listing-duplicate-appeals")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List authorized duplicate appeals" })
  @ApiAccessAuth()
  @ApiZodResponse(duplicateAppealListResponseSchema)
  appeals(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(duplicateAppealQuerySchema) query: DuplicateAppealQuery,
  ) {
    return this.duplicates.appeals(principal, query);
  }

  @Post("listing-duplicate-appeals/:id/resolve")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Uphold or overturn a duplicate appeal" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(duplicateAppealResponseSchema)
  @ApiNotFoundResponse({ description: "Appeal or listing is unavailable." })
  resolveAppeal(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
    @ApiValidatedBody(duplicateAppealDecisionSchema) input: DuplicateAppealDecision,
  ) {
    return this.duplicates.resolveAppeal(principal, params.id, input);
  }
}
