import { fileURLToPath } from "node:url";

import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { LoggerModule } from "nestjs-pino";
import { v7 as uuidv7 } from "uuid";

import { AdminModule } from "@/admin/admin.module.js";
import { AppController } from "@/app.controller.js";
import { AuthModule } from "@/auth/auth.module.js";
import { ApiExceptionFilter } from "@/common/filters/api-exception.filter.js";
import { ApiSuccessInterceptor } from "@/common/interceptors/api-success.interceptor.js";
import { ContactModule } from "@/contact/contact.module.js";
import { GoodsModule } from "@/goods/goods.module.js";
import { HealthController } from "@/health/health.controller.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ListingsModule } from "@/listings/listings.module.js";
import { PhoneVerificationModule } from "@/phone-verification/phone-verification.module.js";
import { PrivacyModule } from "@/privacy/privacy.module.js";
import { ProfilesModule } from "@/profiles/profiles.module.js";
import { ReviewsModule } from "@/reviews/reviews.module.js";
import { ServicesModule } from "@/services/services.module.js";
import { VerificationsModule } from "@/verifications/verifications.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: fileURLToPath(new URL("../../.env", import.meta.url)),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? "info",
        genReqId(_request, response) {
          const requestId = uuidv7();
          response.setHeader("X-Request-Id", requestId);
          return requestId;
        },
        serializers: {
          req(request) {
            return {
              method: request.method,
              url: request.url?.split("?")[0],
            };
          },
        },
        redact: [
          "req.headers.authorization",
          "req.headers.cookie",
          "req.headers.proxy-authorization",
          "req.headers.set-cookie",
          "req.headers.x-api-key",
          "req.headers.x-auth-token",
          "req.headers.x-auth-client-signature",
          "res.headers.set-cookie",
        ],
        ...(process.env.NODE_ENV === "development"
          ? {
              transport: {
                target: "pino-pretty",
                options: { colorize: true, singleLine: true },
              },
            }
          : {}),
      },
    }),
    DatabaseModule,
    AuthModule,
    ContactModule,
    AdminModule,
    ProfilesModule,
    PhoneVerificationModule,
    VerificationsModule,
    ListingsModule,
    GoodsModule,
    ServicesModule,
    ReviewsModule,
    PrivacyModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: ApiSuccessInterceptor },
  ],
})
export class AppModule {}
