import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

import { documentProblemResponses } from "@/common/swagger/schema-decorators.js";

export function setupApiDocs(app: INestApplication): void {
  if (process.env.NODE_ENV === "production") {
    return;
  }

  const config = new DocumentBuilder()
    .setTitle("Grihzo API")
    .setDescription(
      "REST API for authentication, profiles, property listings, and user/admin verification. Successful responses use the standard data/meta envelope; errors use Problem Details. Authenticated endpoints accept the property_access cookie or a Bearer access token.",
    )
    .setVersion("1.0")
    .addCookieAuth("property_access", { type: "apiKey", in: "cookie" }, "access-token")
    .addCookieAuth("property_refresh", { type: "apiKey", in: "cookie" }, "refresh-token")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT" }, "access-bearer")
    .build();
  const document = SwaggerModule.createDocument(app, config);
  documentProblemResponses(document);
  SwaggerModule.setup("docs", app, document, {
    useGlobalPrefix: true,
    jsonDocumentUrl: "docs-json",
  });
}
