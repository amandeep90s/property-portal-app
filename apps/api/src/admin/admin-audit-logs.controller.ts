import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";

import { adminAuditLogListResponseSchema, type AdminAuditLogQuery, adminAuditLogQuerySchema } from "@repo/contracts";
import { AdminAuditLogsService } from "@/admin/admin-audit-logs.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ApiAccessAuth, ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("admin/audit-logs")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin audit logs")
export class AdminAuditLogsController {
  constructor(private readonly auditLogs: AdminAuditLogsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List audit log entries for administrators with global AUDIT_READ permission" })
  @ApiAccessAuth()
  @ApiZodResponse(adminAuditLogListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "An administrator session is required." })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminAuditLogQuerySchema) query: AdminAuditLogQuery,
  ) {
    return this.auditLogs.list(principal, query);
  }
}
