import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { LoggerModule } from "nestjs-pino";
import { fileURLToPath } from "node:url";
import { AdminModule } from "@/modules/admin/admin.module.js";
import { AuthModule } from "@/modules/auth/auth.module.js";
import { AppController } from "@/app.controller.js";
import { HealthModule } from "@/modules/health/health.module.js";
import { ListingsModule } from "@/modules/listings/listings.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ProfilesModule } from "@/modules/profiles/profiles.module.js";
import { VerificationsModule } from "@/modules/verifications/verifications.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: fileURLToPath(new URL("../../.env", import.meta.url)),
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? "info",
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
    AdminModule,
    ProfilesModule,
    VerificationsModule,
    ListingsModule,
    HealthModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
