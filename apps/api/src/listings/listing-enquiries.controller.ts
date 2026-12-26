import { Controller, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type EnquiryCreateInput,
  enquiryCreateResponseSchema,
  enquiryCreateSchema,
  publicListingSlugSchema,
  sellerEnquiryIdSchema,
  sellerEnquiryListResponseSchema,
  type SellerEnquiryQuery,
  sellerEnquiryQuerySchema,
  type SellerEnquiryStatusInput,
  sellerEnquiryStatusInputSchema,
  sellerEnquiryStatusResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthenticatedRequest, AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ListingEnquiriesService } from "@/listings/listing-enquiries.service.js";

@Controller()
@ApiTags("Enquiries")
export class ListingEnquiriesController {
  constructor(private readonly enquiries: ListingEnquiriesService) {}

  @Post("listings/:slug/enquiries")
  @UseGuards(ThrottlerGuard, OptionalAccessTokenGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Submit an enquiry and reveal the seller's verified phone",
    description:
      "Consent is required. Authentication is optional; when supplied, the enquiry is associated with that customer account.",
  })
  @ApiParam({ name: "slug", description: "Published listing slug." })
  @ApiZodResponse(enquiryCreateResponseSchema, HttpStatus.CREATED)
  @ApiNotFoundResponse({ description: "Listing not found or seller contact unavailable." })
  @ApiTooManyRequestsResponse({
    description: "The IP or phone number has reached its enquiry limit.",
  })
  @ApiUnauthorizedResponse({ description: "The supplied access token is invalid or expired." })
  create(
    @Param("slug", new ZodValidationPipe(publicListingSlugSchema)) slug: string,
    @ApiValidatedBody(enquiryCreateSchema) body: EnquiryCreateInput,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.enquiries.create(slug, body, request.authPrincipal?.userId);
  }

  @Get("seller/enquiries")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List enquiries for the current seller" })
  @ApiAccessAuth()
  @ApiZodResponse(sellerEnquiryListResponseSchema)
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerEnquiryQuerySchema) query: SellerEnquiryQuery,
  ) {
    return this.enquiries.listForSeller(principal.userId, query);
  }

  @Patch("seller/enquiries/:id/status")
  @UseGuards(ThrottlerGuard, AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update the response status of an owned enquiry" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(sellerEnquiryStatusResponseSchema)
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({ description: "Enquiry not found or not owned by the current seller." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  updateStatus(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(sellerEnquiryIdSchema)) params: { id: string },
    @ApiValidatedBody(sellerEnquiryStatusInputSchema) body: SellerEnquiryStatusInput,
  ) {
    return this.enquiries.updateStatus(principal.userId, params.id, body);
  }
}
