import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { adminAccessResponseSchema } from "@repo/contracts";
import { AdminAccessService } from "@/modules/admin/services/admin-access.service.js";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ApiAccessAuth, ApiZodResponse } from "@/openapi/schema-decorators.js";

@Controller("admin/access")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin access")
export class AdminAccessController {
  constructor(private readonly access: AdminAccessService) {}

  @Get("me")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Get the current administrator's access grants" })
  @ApiAccessAuth()
  @ApiZodResponse(adminAccessResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "An active administrator MFA session is required." })
  getMine(@CurrentUser() principal: AuthPrincipal) {
    return this.access.getMine(principal);
  }
}
