import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { AdminPrivacyRequestsController, PrivacyRequestsController } from "@/privacy/privacy-requests.controller.js";
import { PrivacyRequestsRepository } from "@/privacy/privacy-requests.repository.js";
import { PrivacyRequestsService } from "@/privacy/privacy-requests.service.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [PrivacyRequestsController, AdminPrivacyRequestsController],
  providers: [PrivacyRequestsRepository, PrivacyRequestsService],
})
export class PrivacyModule {}
