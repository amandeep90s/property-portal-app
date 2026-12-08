import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  createReviewSchema,
  publicReviewListParamsSchema,
  publicReviewListResponseSchema,
  publicReviewQuerySchema,
  reviewCreateResponseSchema,
  type CreateReviewInput,
  type PublicReviewQuery,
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
import { ReviewsService } from "@/reviews/reviews.service.js";

@Controller("reviews")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Reviews")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Submit a review after a recorded enquiry",
    description:
      "USER targets use a profile username; LISTING and SERVICE targets use UUIDs. Each customer may review a target once; new reviews are pending moderation.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(reviewCreateResponseSchema, HttpStatus.CREATED)
  @ApiForbiddenResponse({ description: "A matching recorded enquiry is required." })
  @ApiConflictResponse({ description: "The customer has already reviewed this target." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@CurrentUser() principal: AuthPrincipal, @ApiValidatedBody(createReviewSchema) body: CreateReviewInput) {
    return this.reviews.create(principal.userId, body);
  }
}

@Controller("profiles/:username/reviews")
@UseGuards(ThrottlerGuard)
@ApiTags("Reviews")
export class PublicReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List approved reviews received by a public profile",
    description: "Only approved reviews are returned; totals and average ratings use approved reviews only.",
  })
  @ApiParam({ name: "username" })
  @ApiZodResponse(publicReviewListResponseSchema)
  @ApiNotFoundResponse({ description: "Profile not found." })
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  list(
    @Param(new ZodValidationPipe(publicReviewListParamsSchema)) params: { username: string },
    @ApiValidatedQuery(publicReviewQuerySchema) query: PublicReviewQuery,
  ) {
    return this.reviews.listApprovedForUsername(params.username, query);
  }
}
