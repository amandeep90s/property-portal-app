import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "@/modules/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { PrismaVerificationsRepository } from "@/modules/verifications/repositories/prisma-verifications.repository.js";
import { VerificationsController } from "@/modules/verifications/verifications.controller.js";
import { VerificationsService } from "@/modules/verifications/services/verifications.service.js";
import { PrismaVerificationDocumentsRepository } from "@/modules/verifications/repositories/prisma-verification-documents.repository.js";
import { VerificationDocumentsController } from "@/modules/verifications/verification-documents.controller.js";
import { VerificationDocumentsService } from "@/modules/verifications/services/verification-documents.service.js";
import { VerificationDocumentStorageService } from "@/modules/verifications/services/verification-document-storage.service.js";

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
  exports: [VerificationDocumentsService],
})
export class VerificationsModule {}
