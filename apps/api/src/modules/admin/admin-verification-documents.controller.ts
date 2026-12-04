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
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminVerificationIdSchema,
  verificationDocumentParamsSchema,
  verificationDocumentAccessResponseSchema,
  verificationDocumentListResponseSchema,
  type AdminVerificationId,
  type VerificationDocumentParams,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { CurrentUser } from "@/modules/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiAccessAuth, ApiZodResponse } from "@/openapi/schema-decorators.js";
import { VerificationDocumentsService } from "@/modules/verifications/services/verification-documents.service.js";

@Controller("admin/verifications")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin verifications")
export class AdminVerificationDocumentsController {
  constructor(private readonly documents: VerificationDocumentsService) {}

  @Get(":id/documents")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List documents for a verification review" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(verificationDocumentListResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Administrator session or seller-verification permission is required.",
  })
  @ApiNotFoundResponse({ description: "Verification not found." })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminVerificationIdSchema)) params: AdminVerificationId,
  ) {
    return this.documents.listForReview(principal, params.id);
  }

  @Post(":id/documents/:documentId/access")
  @HttpCode(HttpStatus.OK)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a temporary secure document access URL",
    description: "The generated URL expires after 60 seconds.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiParam({ name: "documentId", format: "uuid" })
  @ApiZodResponse(verificationDocumentAccessResponseSchema)
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({
    description: "Administrator session or seller-verification permission is required.",
  })
  @ApiNotFoundResponse({ description: "Verification or document not found." })
  access(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(verificationDocumentParamsSchema))
    params: VerificationDocumentParams,
  ) {
    return this.documents.reviewUrl(principal, params.id, params.documentId);
  }
}
