import { Module } from "@nestjs/common";
import { AdminAccessController } from "@/modules/admin/admin-access.controller.js";
import { AdminAccessService } from "@/modules/admin/services/admin-access.service.js";
import { AdminVerificationsController } from "@/modules/admin/admin-verifications.controller.js";
import { AdminVerificationsService } from "@/modules/admin/services/admin-verifications.service.js";
import { AdminVerificationDocumentsController } from "@/modules/admin/admin-verification-documents.controller.js";
import { PrismaAdminAccessRepository } from "@/modules/admin/repositories/prisma-admin-access.repository.js";
import { PrismaAdminVerificationsRepository } from "@/modules/admin/repositories/prisma-admin-verifications.repository.js";
import { AuthModule } from "@/modules/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { VerificationsModule } from "@/modules/verifications/verifications.module.js";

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
