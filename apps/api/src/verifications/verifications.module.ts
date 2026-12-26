import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
import { S3ObjectStorageModule } from "@/infrastructure/storage/s3-object-storage.module.js";
import { PrismaVerificationDocumentsRepository } from "@/verifications/repositories/prisma-verification-documents.repository.js";
import { PrismaVerificationsRepository } from "@/verifications/repositories/prisma-verifications.repository.js";
import { VerificationDocumentStorageService } from "@/verifications/verification-document-storage.service.js";
import { VerificationDocumentsController } from "@/verifications/verification-documents.controller.js";
import { VerificationDocumentsService } from "@/verifications/verification-documents.service.js";
import { VerificationsController } from "@/verifications/verifications.controller.js";
import { VerificationsService } from "@/verifications/verifications.service.js";

@Module({
  imports: [AuthModule, DatabaseModule, RateLimitModule, S3ObjectStorageModule],
  controllers: [VerificationsController, VerificationDocumentsController],
  providers: [
    VerificationsService,
    PrismaVerificationsRepository,
    PrismaVerificationDocumentsRepository,
    VerificationDocumentsService,
    VerificationDocumentStorageService,
  ],
  exports: [VerificationDocumentsService, VerificationDocumentStorageService],
})
export class VerificationsModule {}
