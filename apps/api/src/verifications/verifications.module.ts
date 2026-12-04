import { Module } from "@nestjs/common";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { PrismaVerificationsRepository } from "@/verifications/repositories/prisma-verifications.repository.js";
import { VerificationsController } from "@/verifications/verifications.controller.js";
import { VerificationsService } from "@/verifications/verifications.service.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [VerificationsController],
  providers: [VerificationsService, PrismaVerificationsRepository],
})
export class VerificationsModule {}
