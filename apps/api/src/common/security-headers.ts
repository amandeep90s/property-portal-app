import { randomBytes } from "node:crypto";

import type { NestExpressApplication } from "@nestjs/platform-express";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";

export function applySecurityHeaders(app: NestExpressApplication): void {
  app.disable("x-powered-by");
  app.use((req: Request, res: Response, next: NextFunction) => {
    const docsPath = "/api/v1/docs";
    if (req.path === docsPath || req.path.startsWith(`${docsPath}/`)) {
      const nonce = randomBytes(16).toString("base64");
      res.locals.swaggerCspNonce = nonce;
      res.send = new Proxy(res.send, {
        apply(target, thisArg, args: [unknown, ...unknown[]]) {
          const [body] = args;
          if (typeof body === "string" && /<html\b/i.test(body)) {
            args[0] = body.replace(/<script(?![^>]*\bnonce=)(?=[\s>])/gi, `<script nonce="${nonce}"`);
          }
          return Reflect.apply(target, thisArg, args);
        },
      });
    }
    next();
  });
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          frameAncestors: ["'none'"],
          fontSrc: ["'self'", "data:"],
          scriptSrc: [
            "'self'",
            (_req, res) => {
              const nonce: unknown =
                "locals" in res &&
                typeof res.locals === "object" &&
                res.locals !== null &&
                "swaggerCspNonce" in res.locals
                  ? res.locals.swaggerCspNonce
                  : undefined;
              return typeof nonce === "string" ? `'nonce-${nonce}'` : "'self'";
            },
          ],
          // Swagger UI ships inline style blocks and style attributes. Keep
          // inline styles scoped here instead of allowing remote style hosts.
          styleSrc: ["'self'", "'unsafe-inline'"],
          workerSrc: ["'none'"],
        },
      },
    }),
  );
}
