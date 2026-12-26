import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import { Logger } from "nestjs-pino";

import { AppModule } from "@/app.module.js";
import { applySecurityHeaders } from "@/common/security-headers.js";
import { setupApiDocs } from "@/common/swagger/setup-api-docs.js";
import { parseTrustedProxies } from "@/common/trusted-proxies.js";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set("trust proxy", parseTrustedProxies(process.env.TRUSTED_PROXIES));
  app.setGlobalPrefix("api/v1");
  applySecurityHeaders(app);
  setupApiDocs(app);
  app.use(cookieParser());
  app.useLogger(app.get(Logger));
  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
    credentials: true,
  });
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3001);
}

void bootstrap();
