import { Controller, Get, Header, Param, Post, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  createListingAuthorizationSchema,
  listingAuthorizationIdSchema,
  listingAuthorizationListResponseSchema,
  listingAuthorizationResponseSchema,
  sellerListingAuthorizationsQuerySchema,
  type CreateListingAuthorization,
  type ListingAuthorizationId,
  type SellerListingAuthorizationsQuery,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedQuery,
  ApiValidatedMultipartBody,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ListingAuthorizationsService } from "@/listings/listing-authorizations.service.js";
import { MAX_DOCUMENT_BYTES, type VerificationUploadFile } from "@/verifications/verification-documents.service.js";

@Controller()
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Listing authority")
export class ListingAuthorizationsController {
  constructor(private readonly authorizations: ListingAuthorizationsService) {}

  @Post("listings/drafts/:id/authority")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Submit listing-authority evidence",
    description:
      "Synthetic development/test foundation only. Uploads one private PDF, JPEG, or PNG document (maximum 5 MiB) with an authority claim for an owned listing draft.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid", description: "Listing draft ID." })
  @ApiZodResponse(listingAuthorizationResponseSchema, 201)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_DOCUMENT_BYTES + 1, files: 1, fields: 2, fieldSize: 256, parts: 4 },
    }),
  )
  create(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(listingAuthorizationIdSchema)) params: ListingAuthorizationId,
    @ApiValidatedMultipartBody(createListingAuthorizationSchema) body: CreateListingAuthorization,
    @UploadedFile() file: VerificationUploadFile | undefined,
  ) {
    return this.authorizations.create(principal.userId, params.id, body, file);
  }

  @Get("seller/listing-authorizations")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List authority submissions for an owned listing" })
  @ApiAccessAuth()
  @ApiZodResponse(listingAuthorizationListResponseSchema)
  listMine(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerListingAuthorizationsQuerySchema)
    query: SellerListingAuthorizationsQuery,
  ) {
    return this.authorizations.listMine(principal.userId, query.listingId);
  }
}
