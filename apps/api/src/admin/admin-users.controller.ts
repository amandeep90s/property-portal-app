import { Controller, Get, Header, Param, Patch, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminUserIdSchema,
  adminUserListResponseSchema,
  adminUserQuerySchema,
  adminUserStatusPatchSchema,
  adminUserStatusResponseSchema,
  type AdminUserId,
  type AdminUserQuery,
  type AdminUserStatusPatch,
} from "@repo/contracts";
import { AdminUsersService } from "@/admin/admin-users.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";

@Controller("admin/users")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin users")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({ description: "An admin MFA session is required." })
export class AdminUsersController {
  constructor(private readonly users: AdminUsersService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List non-admin user accounts",
    description: "Requires global USER_SUPPORT permission.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminUserListResponseSchema)
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminUserQuerySchema) query: AdminUserQuery,
  ) {
    return this.users.list(principal, query);
  }

  @Patch(":id/status")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Suspend or reactivate a user",
    description:
      "Requires global USER_SUPPORT permission and a reason; admin accounts cannot be changed.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminUserStatusResponseSchema)
  @ApiNotFoundResponse({ description: "User not found or status change unavailable." })
  changeStatus(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminUserIdSchema)) params: AdminUserId,
    @ApiValidatedBody(adminUserStatusPatchSchema) patch: AdminUserStatusPatch,
  ) {
    return this.users.changeStatus(principal, params.id, patch);
  }
}
