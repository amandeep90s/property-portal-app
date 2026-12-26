import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { AdminServicesController } from "@/services/admin-services.controller.js";
import { ProviderServicesController } from "@/services/provider-services.controller.js";
import { PrismaServiceEnquiriesRepository } from "@/services/repositories/prisma-service-enquiries.repository.js";
import { PrismaServicesRepository } from "@/services/repositories/prisma-services.repository.js";
import {
  ProviderServiceEnquiriesController,
  ServiceEnquiriesController,
} from "@/services/service-enquiries.controller.js";
import { ServiceEnquiriesService } from "@/services/service-enquiries.service.js";
import { ServicesController } from "@/services/services.controller.js";
import { ServicesService } from "@/services/services.service.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [
    ServicesController,
    ProviderServicesController,
    AdminServicesController,
    ServiceEnquiriesController,
    ProviderServiceEnquiriesController,
  ],
  providers: [ServicesService, PrismaServicesRepository, ServiceEnquiriesService, PrismaServiceEnquiriesRepository],
  exports: [ServicesService],
})
export class ServicesModule {}
