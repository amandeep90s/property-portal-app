import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthController } from "@/auth/auth.controller.js";
import { AuthService } from "@/auth/auth.service.js";
import { EmailService } from "@/auth/email.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

@Module({
  imports: [
    DatabaseModule,
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
  ],
  controllers: [AuthController],
  providers: [AccessTokenGuard, AuthService, EmailService, PrismaAuthRepository, ThrottlerGuard],
  exports: [AccessTokenGuard, AuthService],
})
export class AuthModule {}
