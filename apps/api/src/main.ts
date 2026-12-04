import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import { AppModule } from "@/app.module.js";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api/v1");
  const swaggerConfig = new DocumentBuilder()
    .setTitle("Property Portal API")
    .setDescription(
      "REST API for authentication, profiles, property listings, and user/admin verification. Successful responses use the standard data/meta envelope; errors use Problem Details. Authenticated endpoints accept the property_access cookie or a Bearer access token.",
    )
    .setVersion("1.0")
    .addCookieAuth("property_access", { type: "apiKey", in: "cookie" }, "access-token")
    .addCookieAuth("property_refresh", { type: "apiKey", in: "cookie" }, "refresh-token")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT" }, "access-bearer")
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("docs", app, swaggerDocument, {
    useGlobalPrefix: true,
    jsonDocumentUrl: "docs-json",
  });
  app.use(helmet());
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
