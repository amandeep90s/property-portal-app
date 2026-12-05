import { Module } from "@nestjs/common";
import { AdminAccessController } from "@/admin/admin-access.controller.js";
import { AdminAccessService } from "@/admin/admin-access.service.js";
import { AdminCatalogController } from "@/admin/admin-catalog.controller.js";
import { AdminCatalogService } from "@/admin/admin-catalog.service.js";
import { AdminDashboardController } from "@/admin/admin-dashboard.controller.js";
import { AdminDashboardService } from "@/admin/admin-dashboard.service.js";
import { PrismaAdminCatalogRepository } from "@/admin/repositories/prisma-admin-catalog.repository.js";
import { PrismaAdminDashboardRepository } from "@/admin/repositories/prisma-admin-dashboard.repository.js";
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
    AdminCatalogController,
    AdminDashboardController,
    AdminVerificationsController,
    AdminVerificationDocumentsController,
  ],
  providers: [
    AdminAccessService,
    AdminCatalogService,
    AdminDashboardService,
    PrismaAdminDashboardRepository,
    PrismaAdminCatalogRepository,
    AdminVerificationsService,
    PrismaAdminAccessRepository,
    PrismaAdminVerificationsRepository,
  ],
})
export class AdminModule {}
