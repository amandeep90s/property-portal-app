import { Module } from "@nestjs/common";
import { AdminAccessController } from "@/admin/admin-access.controller.js";
import { AdminAccessService } from "@/admin/admin-access.service.js";
import { AdminVerificationsController } from "@/admin/admin-verifications.controller.js";
import { AdminVerificationsService } from "@/admin/admin-verifications.service.js";
import { AdminVerificationDocumentsController } from "@/admin/admin-verification-documents.controller.js";
import { PrismaAdminAccessRepository } from "@/admin/repositories/prisma-admin-access.repository.js";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { VerificationsModule } from "@/verifications/verifications.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, VerificationsModule],
  controllers: [
    AdminAccessController,
    AdminVerificationsController,
    AdminVerificationDocumentsController,
  ],
  providers: [
    AdminAccessService,
    AdminVerificationsService,
    PrismaAdminAccessRepository,
    PrismaAdminVerificationsRepository,
  ],
})
export class AdminModule {}
