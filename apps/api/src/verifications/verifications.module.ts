import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { PrismaVerificationsRepository } from "@/verifications/repositories/prisma-verifications.repository.js";
import { VerificationsController } from "@/verifications/verifications.controller.js";
import { VerificationsService } from "@/verifications/verifications.service.js";
import { PrismaVerificationDocumentsRepository } from "@/verifications/repositories/prisma-verification-documents.repository.js";
import { VerificationDocumentsController } from "@/verifications/verification-documents.controller.js";
import { VerificationDocumentsService } from "@/verifications/verification-documents.service.js";
import { VerificationDocumentStorageService } from "@/verifications/verification-document-storage.service.js";

@Module({
  imports: [AuthModule, DatabaseModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [VerificationsController, VerificationDocumentsController],
  providers: [
    VerificationsService,
    PrismaVerificationsRepository,
    PrismaVerificationDocumentsRepository,
    VerificationDocumentsService,
    VerificationDocumentStorageService,
    ThrottlerGuard,
  ],
  exports: [VerificationDocumentsService, VerificationDocumentStorageService],
})
export class VerificationsModule {}
