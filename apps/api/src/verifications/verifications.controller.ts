import { Controller, Get, Header, Query, UseGuards } from "@nestjs/common";
import { verificationListQuerySchema, type VerificationListQuery } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { VerificationsService } from "@/verifications/verifications.service.js";

@Controller("verifications")
@UseGuards(AccessTokenGuard)
export class VerificationsController {
  constructor(private readonly verifications: VerificationsService) {}

  @Get("me")
  @Header("Cache-Control", "no-store")
  listMine(
    @CurrentUser() user: AuthPrincipal,
    @Query(new ZodValidationPipe(verificationListQuerySchema)) query: VerificationListQuery,
  ) {
    return this.verifications.listMine(user.userId, query);
  }
}
