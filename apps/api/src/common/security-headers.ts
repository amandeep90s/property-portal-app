import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";

export function applySecurityHeaders(app: NestExpressApplication): void {
  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          frameAncestors: ["'none'"],
          fontSrc: ["'self'", "data:"],
          // Swagger UI ships inline style blocks and style attributes. Keep
          // inline styles scoped here instead of allowing remote style hosts.
          styleSrc: ["'self'", "'unsafe-inline'"],
          workerSrc: ["'none'"],
        },
      },
    }),
  );
}
