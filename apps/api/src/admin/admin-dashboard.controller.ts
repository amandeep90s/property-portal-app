import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { adminDashboardResponseSchema } from "@repo/contracts";
import { AdminDashboardService } from "@/admin/admin-dashboard.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ApiAccessAuth, ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("admin/dashboard")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin dashboard")
export class AdminDashboardController {
  constructor(private readonly dashboard: AdminDashboardService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get scoped admin dashboard counts",
    description:
      "Returns null for metrics without the relevant permission. Published is a status count, not active inventory; enquiry counts are not deduplicated.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminDashboardResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication or an active session is required." })
  @ApiForbiddenResponse({ description: "An admin MFA session is required." })
  getDashboard(@CurrentUser() principal: AuthPrincipal) {
    return this.dashboard.getDashboard(principal);
  }
}
