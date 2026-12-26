import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ManualPhoneVerificationController } from "@/phone-verification/manual-phone-verification.controller.js";
import { ManualPhoneVerificationService } from "@/phone-verification/manual-phone-verification.service.js";
import { PrismaManualPhoneVerificationRepository } from "@/phone-verification/repositories/prisma-manual-phone-verification.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [ManualPhoneVerificationController],
  providers: [ManualPhoneVerificationService, PrismaManualPhoneVerificationRepository],
  exports: [ManualPhoneVerificationService],
})
export class PhoneVerificationModule {}
