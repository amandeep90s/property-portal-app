import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  adminVerificationIdSchema,
  verificationDocumentParamsSchema,
  type AdminVerificationId,
  type VerificationDocumentParams,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { VerificationDocumentsService } from "@/verifications/verification-documents.service.js";

@Controller("admin/verifications")
@UseGuards(AccessTokenGuard)
export class AdminVerificationDocumentsController {
  constructor(private readonly documents: VerificationDocumentsService) {}

  @Get(":id/documents")
  @Header("Cache-Control", "no-store")
  list(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
  ) {
    return this.documents.listForReview(principal, params.id);
  }

  @Post(":id/documents/:documentId/access")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  access(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(verificationDocumentParamsSchema))
    params: VerificationDocumentParams,
  ) {
    return this.documents.reviewUrl(principal, params.id, params.documentId);
  }
}
