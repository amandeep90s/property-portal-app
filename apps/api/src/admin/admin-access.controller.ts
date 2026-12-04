import { Controller, Get, Header, UseGuards } from "@nestjs/common";
import { AdminAccessService } from "@/admin/admin-access.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Controller("admin/access")
@UseGuards(AccessTokenGuard)
export class AdminAccessController {
  constructor(private readonly access: AdminAccessService) {}

  @Get("me")
  @Header("Cache-Control", "no-store")
  getMine(@CurrentUser() principal: AuthPrincipal) {
    return this.access.getMine(principal);
  }
}
