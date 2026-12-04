import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { AuthController } from "@/modules/auth/auth.controller.js";
import { AuthService } from "@/modules/auth/services/auth.service.js";
import { EmailService } from "@/modules/auth/providers/email.service.js";
import { PrismaAuthRepository } from "@/modules/auth/repositories/prisma-auth.repository.js";
import { PrismaPhoneVerificationRepository } from "@/modules/auth/repositories/prisma-phone-verification.repository.js";
import { PhoneVerificationController } from "@/modules/auth/phone-verification.controller.js";
import { PhoneVerificationService } from "@/modules/auth/services/phone-verification.service.js";
import { WhatsappCloudService } from "@/modules/auth/providers/whatsapp-cloud.service.js";

@Module({
  imports: [
    DatabaseModule,
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [AuthController, PhoneVerificationController],
  providers: [
    AccessTokenGuard,
    AuthService,
    EmailService,
    PrismaAuthRepository,
    PrismaPhoneVerificationRepository,
    PhoneVerificationService,
    WhatsappCloudService,
    ThrottlerGuard,
  ],
  exports: [AccessTokenGuard, AuthService],
})
export class AuthModule {}
