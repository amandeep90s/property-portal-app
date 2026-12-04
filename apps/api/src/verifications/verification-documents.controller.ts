import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  adminVerificationIdSchema,
  verificationDocumentUploadSchema,
  verificationDraftSchema,
  type AdminVerificationId,
  type VerificationDocumentUpload,
  type VerificationDraft,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  MAX_DOCUMENT_BYTES,
  VerificationDocumentsService,
  type VerificationUploadFile,
} from "@/verifications/verification-documents.service.js";

@Controller("verifications")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
export class VerificationDocumentsController {
  constructor(private readonly documents: VerificationDocumentsService) {}

  @Post("drafts")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  createDraft(
    @CurrentUser() principal: AuthPrincipal,
    @Body(new ZodValidationPipe(verificationDraftSchema)) body: VerificationDraft,
  ) {
    return this.documents.createDraft(principal.userId, body);
  }

  @Post(":id/documents")
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_DOCUMENT_BYTES + 1, files: 1, fields: 1, fieldSize: 256, parts: 3 },
    }),
  )
  upload(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
    @Body(new ZodValidationPipe(verificationDocumentUploadSchema)) body: VerificationDocumentUpload,
    @UploadedFile() file: VerificationUploadFile | undefined,
  ) {
    return this.documents.upload(principal.userId, params.id, body, file);
  }

  @Post(":id/submit")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
  ) {
    return this.documents.submit(principal.userId, params.id);
  }
}
