import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";

import {
  type VerificationListQuery,
  verificationListQuerySchema,
  verificationListResponseSchema,
  type VerificationRequirementsQuery,
  verificationRequirementsQuerySchema,
  verificationRequirementsResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { VerificationsService } from "@/verifications/verifications.service.js";

@Controller("verifications")
@UseGuards(AccessTokenGuard)
@ApiTags("Verifications")
export class VerificationsController {
  constructor(private readonly verifications: VerificationsService) {}

  @Get("requirements")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get verification requirements",
    description: "Returns the foundation requirement matrix. Builder activation is not yet implemented.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(verificationRequirementsResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  requirements(@ApiValidatedQuery(verificationRequirementsQuerySchema) query: VerificationRequirementsQuery) {
    return this.verifications.requirements(query.accountType);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List the current user's verifications",
    description: "Returns verification records and their current review status.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(verificationListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  listMine(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedQuery(verificationListQuerySchema) query: VerificationListQuery,
  ) {
    return this.verifications.listMine(user.userId, query);
  }
}
