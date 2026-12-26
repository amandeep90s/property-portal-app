import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";

import { adminEnquiryListResponseSchema, type SellerEnquiryQuery, sellerEnquiryQuerySchema } from "@repo/contracts";
import { AdminEnquiriesService } from "@/admin/admin-enquiries.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("admin/enquiries")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin enquiries")
export class AdminEnquiriesController {
  constructor(private readonly enquiries: AdminEnquiriesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List property enquiries with consent for administrator access" })
  @ApiAccessAuth()
  @ApiZodResponse(adminEnquiryListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "An administrator session is required." })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(sellerEnquiryQuerySchema) query: SellerEnquiryQuery,
  ) {
    return this.enquiries.list(principal, query);
  }
}
