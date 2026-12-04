import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import {
  verificationListQuerySchema,
  verificationListResponseSchema,
  type VerificationListQuery,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/openapi/schema-decorators.js";
import { VerificationsService } from "@/modules/verifications/services/verifications.service.js";

@Controller("verifications")
@UseGuards(AccessTokenGuard)
@ApiTags("Verifications")
export class VerificationsController {
  constructor(private readonly verifications: VerificationsService) {}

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
