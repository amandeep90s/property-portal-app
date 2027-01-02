import { Module } from "@nestjs/common";

import { AdminAccessController } from "@/admin/admin-access.controller.js";
import { AdminAccessService } from "@/admin/admin-access.service.js";
import { AdminAuditLogsController } from "@/admin/admin-audit-logs.controller.js";
import { AdminAuditLogsService } from "@/admin/admin-audit-logs.service.js";
import { AdminCatalogController } from "@/admin/admin-catalog.controller.js";
import { AdminCatalogService } from "@/admin/admin-catalog.service.js";
import { AdminDashboardController } from "@/admin/admin-dashboard.controller.js";
import { AdminDashboardService } from "@/admin/admin-dashboard.service.js";
import { AdminEnquiriesController } from "@/admin/admin-enquiries.controller.js";
import { AdminEnquiriesService } from "@/admin/admin-enquiries.service.js";
import { AdminListingAuthorizationsController } from "@/admin/admin-listing-authorizations.controller.js";
import { AdminListingDuplicatesController } from "@/admin/admin-listing-duplicates.controller.js";
import { AdminListingsController } from "@/admin/admin-listings.controller.js";
import { AdminModerationController } from "@/admin/admin-moderation.controller.js";
import { AdminModerationService } from "@/admin/admin-moderation.service.js";
import { AdminPhoneVerificationsController } from "@/admin/admin-phone-verifications.controller.js";
import { AdminPhoneVerificationsService } from "@/admin/admin-phone-verifications.service.js";
import { AdminTickerCampaignsController } from "@/admin/admin-ticker-campaigns.controller.js";
import { AdminTickerCampaignsService } from "@/admin/admin-ticker-campaigns.service.js";
import { AdminUsersController } from "@/admin/admin-users.controller.js";
import { AdminUsersService } from "@/admin/admin-users.service.js";
import { AdminVerificationDocumentsController } from "@/admin/admin-verification-documents.controller.js";
import { AdminVerificationsController } from "@/admin/admin-verifications.controller.js";
import { AdminVerificationsService } from "@/admin/admin-verifications.service.js";
import { PrismaAdminAccessRepository } from "@/admin/repositories/prisma-admin-access.repository.js";
import { PrismaAdminAuditLogsRepository } from "@/admin/repositories/prisma-admin-audit-logs.repository.js";
import { PrismaAdminCatalogRepository } from "@/admin/repositories/prisma-admin-catalog.repository.js";
import { PrismaAdminDashboardRepository } from "@/admin/repositories/prisma-admin-dashboard.repository.js";
import { PrismaAdminEnquiriesRepository } from "@/admin/repositories/prisma-admin-enquiries.repository.js";
import { PrismaAdminModerationRepository } from "@/admin/repositories/prisma-admin-moderation.repository.js";
import { PrismaAdminPhoneVerificationsRepository } from "@/admin/repositories/prisma-admin-phone-verifications.repository.js";
import { PrismaAdminTickerCampaignsRepository } from "@/admin/repositories/prisma-admin-ticker-campaigns.repository.js";
import { PrismaAdminUsersRepository } from "@/admin/repositories/prisma-admin-users.repository.js";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";
import { TickerCampaignsController } from "@/admin/ticker-campaigns.controller.js";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ListingsModule } from "@/listings/listings.module.js";
import { VerificationsModule } from "@/verifications/verifications.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, VerificationsModule, ListingsModule],
  controllers: [
    AdminAccessController,
    AdminAuditLogsController,
    AdminCatalogController,
    AdminTickerCampaignsController,
    TickerCampaignsController,
    AdminDashboardController,
    AdminEnquiriesController,
    AdminModerationController,
    AdminUsersController,
    AdminPhoneVerificationsController,
    AdminVerificationsController,
    AdminVerificationDocumentsController,
    AdminListingsController,
    AdminListingAuthorizationsController,
    AdminListingDuplicatesController,
  ],
  providers: [
    AdminAccessService,
    AdminAuditLogsService,
    PrismaAdminAuditLogsRepository,
    AdminCatalogService,
    AdminTickerCampaignsService,
    PrismaAdminTickerCampaignsRepository,
    AdminDashboardService,
    AdminEnquiriesService,
    PrismaAdminEnquiriesRepository,
    AdminModerationService,
    AdminUsersService,
    AdminPhoneVerificationsService,
    PrismaAdminPhoneVerificationsRepository,
    PrismaAdminDashboardRepository,
    PrismaAdminModerationRepository,
    PrismaAdminUsersRepository,
    PrismaAdminCatalogRepository,
    AdminVerificationsService,
    PrismaAdminAccessRepository,
    PrismaAdminVerificationsRepository,
  ],
})
export class AdminModule {}
