import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { AuthController } from "@/auth/auth.controller.js";
import { AuthService } from "@/auth/auth.service.js";
import { EmailService } from "@/auth/email.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";
import { PrismaPhoneVerificationRepository } from "@/auth/repositories/prisma-phone-verification.repository.js";
import { PhoneVerificationController } from "@/auth/phone-verification.controller.js";
import { PhoneVerificationService } from "@/auth/phone-verification.service.js";
import { WhatsappCloudService } from "@/auth/whatsapp-cloud.service.js";

@Module({
  imports: [DatabaseModule, JwtModule.register({}), ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [AuthController, PhoneVerificationController],
  providers: [
    AccessTokenGuard,
    OptionalAccessTokenGuard,
    AuthService,
    EmailService,
    PrismaAuthRepository,
    PrismaPhoneVerificationRepository,
    PhoneVerificationService,
    WhatsappCloudService,
    ThrottlerGuard,
  ],
  exports: [AccessTokenGuard, OptionalAccessTokenGuard, AuthService],
})
export class AuthModule {}
