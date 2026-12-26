import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";

import { adminDashboardResponseSchema } from "@repo/contracts";
import { AdminDashboardService } from "@/admin/admin-dashboard.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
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
      "Returns null for metrics without the relevant permission. Checked sellers require both seller-verification and listing-moderation permissions and count active owner/dealer accounts with a verified phone, current verified identity, and a published, unexpired listing; dealer-business verification is not required. Active inventory includes only published, unexpired listings owned by active sellers. Valid enquiries exclude spam; repeated enquiries suppressed by the enquiry flow are not stored as separate records.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminDashboardResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication or an active session is required." })
  @ApiForbiddenResponse({ description: "An admin session is required." })
  getDashboard(@CurrentUser() principal: AuthPrincipal) {
    return this.dashboard.getDashboard(principal);
  }
}
