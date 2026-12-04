import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  adminVerificationIdSchema,
  adminVerificationQueueQuerySchema,
  adminVerificationRejectSchema,
  type AdminVerificationId,
  type AdminVerificationQueueQuery,
  type AdminVerificationReject,
} from "@repo/contracts";
import { AdminVerificationsService } from "@/admin/admin-verifications.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";

@Controller("admin/verifications")
@UseGuards(AccessTokenGuard)
export class AdminVerificationsController {
  constructor(private readonly verifications: AdminVerificationsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list(
    @CurrentUser() principal: AuthPrincipal,
    @Query(new ZodValidationPipe(adminVerificationQueueQuerySchema))
    query: AdminVerificationQueueQuery,
  ) {
    return this.verifications.listQueue(principal, query);
  }

  @Post(":id/start-review")
  @HttpCode(HttpStatus.OK)
  startReview(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
  ) {
    return this.verifications.startReview(principal, params.id);
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  reject(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
    @Body(new ZodValidationPipe(adminVerificationRejectSchema)) body: AdminVerificationReject,
  ) {
    return this.verifications.reject(principal, params.id, body.reason);
  }

  @Post(":id/approve")
  @HttpCode(HttpStatus.OK)
  approve(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) _params: AdminVerificationId,
  ) {
    return this.verifications.approve(principal);
  }
}
