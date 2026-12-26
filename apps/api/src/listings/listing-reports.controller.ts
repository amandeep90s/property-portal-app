import { Controller, Header, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type DuplicateId,
  duplicateIdSchema,
  type ListingDuplicateReportCreate,
  listingDuplicateReportCreateSchema,
  listingDuplicateReportResponseSchema,
} from "@repo/contracts";
import type { AuthenticatedRequest } from "@/auth/auth.types.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiValidatedBody, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { ListingReportsService } from "@/listings/listing-reports.service.js";

@Controller()
@ApiTags("Listing reports")
export class ListingReportsController {
  constructor(private readonly reports: ListingReportsService) {}

  @Post("listings/:id/duplicate-reports")
  @UseGuards(ThrottlerGuard, OptionalAccessTokenGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Report a published listing as a possible duplicate" })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(listingDuplicateReportResponseSchema, HttpStatus.CREATED)
  @ApiForbiddenResponse({ description: "You cannot report your own listing." })
  @ApiNotFoundResponse({ description: "Listing not found or unavailable for reporting." })
  @ApiUnauthorizedResponse({ description: "The supplied access token is invalid or expired." })
  create(
    @Param(new ZodValidationPipe(duplicateIdSchema)) params: DuplicateId,
    @ApiValidatedBody(listingDuplicateReportCreateSchema) body: ListingDuplicateReportCreate,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.reports.create(params.id, body, request.authPrincipal?.userId);
  }
}
