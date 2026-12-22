import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { AuthController } from "@/auth/auth.controller.js";
import { AuthService } from "@/auth/auth.service.js";
import { EmailService } from "@/auth/email.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

@Module({
  imports: [DatabaseModule, JwtModule.register({}), RateLimitModule],
  controllers: [AuthController],
  providers: [
    AccessTokenGuard,
    OptionalAccessTokenGuard,
    AuthService,
    EmailService,
    PrismaAuthRepository,
  ],
  exports: [AccessTokenGuard, OptionalAccessTokenGuard, AuthService, EmailService],
})
export class AuthModule {}
