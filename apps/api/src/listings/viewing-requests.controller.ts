import { Controller, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiBadRequestResponse,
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
  type ViewingRequestCreateInput,
  viewingRequestCreateSchema,
  type ViewingRequestCustomerStatusInput,
  viewingRequestCustomerStatusInputSchema,
  viewingRequestCustomerStatusResponseSchema,
  viewingRequestIdSchema,
  type ViewingRequestListQuery,
  viewingRequestListQuerySchema,
  viewingRequestListResponseSchema,
  viewingRequestResponseSchema,
  type ViewingRequestStatusInput,
  viewingRequestStatusInputSchema,
  viewingRequestStatusResponseSchema,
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
import { ViewingRequestsService } from "@/listings/viewing-requests.service.js";

@Controller()
@ApiTags("Viewing requests")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class ViewingRequestsController {
  constructor(private readonly viewingRequests: ViewingRequestsService) {}

  @Post("listings/:id/viewing-requests")
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Request a viewing for a published listing",
    description:
      "Requires authentication. Submit up to three future time windows ending within 30 days. A request is not a reservation.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(viewingRequestResponseSchema, HttpStatus.CREATED)
  @ApiBadRequestResponse({ description: "Time windows must be valid and within the next 30 days." })
  @ApiForbiddenResponse({ description: "A seller cannot request a viewing for their own listing." })
  @ApiNotFoundResponse({ description: "Listing not found or unavailable for viewing requests." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(viewingRequestIdSchema)) params: { id: string },
    @ApiValidatedBody(viewingRequestCreateSchema) body: ViewingRequestCreateInput,
  ) {
    return this.viewingRequests.create(principal.userId, params.id, body);
  }

  @Get("viewing-requests/me")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the current customer's viewing requests" })
  @ApiAccessAuth()
  @ApiZodResponse(viewingRequestListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  listForCustomer(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(viewingRequestListQuerySchema) query: ViewingRequestListQuery,
  ) {
    return this.viewingRequests.listForCustomer(principal.userId, query);
  }

  @Patch("viewing-requests/:id/status")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Cancel a request or mark a confirmed viewing as completed" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(viewingRequestCustomerStatusResponseSchema)
  @ApiConflictResponse({
    description: "Only a requested or confirmed viewing can be cancelled; completion requires confirmation.",
  })
  @ApiNotFoundResponse({
    description: "Viewing request not found or not owned by the current customer.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  updateCustomerStatus(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(viewingRequestIdSchema)) params: { id: string },
    @ApiValidatedBody(viewingRequestCustomerStatusInputSchema)
    body: ViewingRequestCustomerStatusInput,
  ) {
    return this.viewingRequests.updateCustomerStatus(principal.userId, params.id, body);
  }

  @Get("seller/viewing-requests")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List viewing requests for the current seller" })
  @ApiAccessAuth()
  @ApiZodResponse(viewingRequestListResponseSchema)
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  listForSeller(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(viewingRequestListQuerySchema) query: ViewingRequestListQuery,
  ) {
    return this.viewingRequests.listForSeller(principal.userId, query);
  }

  @Patch("seller/viewing-requests/:id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Confirm or decline an owned viewing request" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(viewingRequestStatusResponseSchema)
  @ApiConflictResponse({ description: "Only a requested viewing can be confirmed or declined." })
  @ApiForbiddenResponse({ description: "An active owner or dealer capability is required." })
  @ApiNotFoundResponse({
    description: "Viewing request not found or not owned by the current seller.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  updateStatus(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(viewingRequestIdSchema)) params: { id: string },
    @ApiValidatedBody(viewingRequestStatusInputSchema) body: ViewingRequestStatusInput,
  ) {
    return this.viewingRequests.updateStatus(principal.userId, params.id, body);
  }
}
