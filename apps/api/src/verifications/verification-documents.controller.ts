import {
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
import { ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  type AdminVerificationId,
  adminVerificationIdSchema,
  type VerificationDocumentUpload,
  verificationDocumentUploadResponseSchema,
  verificationDocumentUploadSchema,
  type VerificationDraft,
  verificationDraftResponseSchema,
  verificationDraftSchema,
  verificationSubmissionResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedMultipartBody,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import {
  MAX_DOCUMENT_BYTES,
  VerificationDocumentsService,
  type VerificationUploadFile,
} from "@/verifications/verification-documents.service.js";

@Controller("verifications")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Verifications")
export class VerificationDocumentsController {
  constructor(private readonly documents: VerificationDocumentsService) {}

  @Post("drafts")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a verification draft",
    description:
      "Creates an identity or business verification draft when private verification-document storage is enabled in development/test.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(verificationDraftResponseSchema, 201, "Verification draft created.")
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  createDraft(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(verificationDraftSchema) body: VerificationDraft,
  ) {
    return this.documents.createDraft(principal.userId, body);
  }

  @Post(":id/documents")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Upload a verification document",
    description:
      "Stores one private PDF, JPEG, or PNG verification document (maximum 5 MiB) in the configured R2-compatible bucket.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid", description: "Verification draft ID." })
  @ApiZodResponse(verificationDocumentUploadResponseSchema, 201, "Document uploaded.")
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: MAX_DOCUMENT_BYTES, files: 1, fields: 1, fieldSize: 256, parts: 3 },
    }),
  )
  upload(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
    @ApiValidatedMultipartBody(verificationDocumentUploadSchema) body: VerificationDocumentUpload,
    @UploadedFile() file: VerificationUploadFile | undefined,
  ) {
    return this.documents.upload(principal.userId, params.id, body, file);
  }

  @Post(":id/submit")
  @ApiOperation({ summary: "Submit a verification and its private document for review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid", description: "Verification draft ID." })
  @ApiZodResponse(verificationSubmissionResponseSchema, HttpStatus.OK, "Verification submitted for review.")
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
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
