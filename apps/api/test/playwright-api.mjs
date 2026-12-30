import "reflect-metadata";

import { timingSafeEqual } from "node:crypto";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.env.NODE_ENV !== "test") {
  throw new Error("The Playwright API requires NODE_ENV=test.");
}

const databaseUrl = process.env.PLAYWRIGHT_TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("PLAYWRIGHT_TEST_DATABASE_URL is required.");
const database = new URL(databaseUrl);
if (
  !["postgres:", "postgresql:"].includes(database.protocol) ||
  !["localhost", "127.0.0.1", "::1", "[::1]"].includes(database.hostname) ||
  !/(?:_playwright|_e2e)$/.test(decodeURIComponent(database.pathname.slice(1)))
) {
  throw new Error("The Playwright database must be local and its name must end in _playwright or _e2e.");
}

const inboxSecret = process.env.PLAYWRIGHT_OTP_INBOX_SECRET;
if (!inboxSecret || Buffer.byteLength(inboxSecret) < 32) {
  throw new Error("PLAYWRIGHT_OTP_INBOX_SECRET must contain at least 32 bytes.");
}
if (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.trim().length < 32) {
  throw new Error("JWT_ACCESS_SECRET must be set to a test-only value of at least 32 characters.");
}
if (!process.env.AUTH_PROXY_SECRET || Buffer.byteLength(process.env.AUTH_PROXY_SECRET) < 32) {
  throw new Error("AUTH_PROXY_SECRET must be set to a test-only value of at least 32 bytes.");
}
const port = Number(process.env.PLAYWRIGHT_TEST_API_PORT ?? "3101");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PLAYWRIGHT_TEST_API_PORT.");

process.env.DATABASE_URL = databaseUrl;
process.env.REDIS_URL = "";

const apiRoot = fileURLToPath(new URL("..", import.meta.url));
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      return nextResolve(pathToFileURL(resolve(apiRoot, "dist", specifier.slice(2))).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const [
  { Test },
  { Logger },
  { default: cookieParser },
  { AppModule },
  { EmailService },
  { PrismaService },
  { applySecurityHeaders },
] = await Promise.all([
  import("@nestjs/testing"),
  import("nestjs-pino"),
  import("cookie-parser"),
  import("../dist/app.module.js"),
  import("../dist/auth/email.service.js"),
  import("../dist/infrastructure/database/prisma.service.js"),
  import("../dist/common/security-headers.js"),
]);

const deliveredCodes = new Map();
const rejectDelivery = async () => {
  throw new Error("This test API only supports mocked sign-in email.");
};
const captureCode = async (email, code) => {
  const normalized = email.toLowerCase();
  if (!normalized.endsWith("@example.test")) {
    throw new Error("The test inbox accepts only synthetic example.test accounts.");
  }
  deliveredCodes.set(normalized, code);
};
const mockEmail = {
  assertConfigured() {},
  isConfigured: () => false,
  sendLoginCode: captureCode,
  sendAdminLoginCode: captureCode,
  sendVerificationEmail: rejectDelivery,
  sendPasswordResetEmail: rejectDelivery,
  sendContactMessage: rejectDelivery,
};

const module = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(EmailService)
  .useValue(mockEmail)
  .compile();
// This API only runs against a disposable local test database. Clear durable
// login counters on startup so rerunning the suite does not inherit lockouts.
await module.get(PrismaService).client.loginCodeLimit.deleteMany();
const app = module.createNestApplication();
app.set("trust proxy", false);
app.use("/__playwright", (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  const provided = Buffer.from(request.get("x-playwright-secret") ?? "");
  const expected = Buffer.from(inboxSecret);
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    response.sendStatus(403);
    return;
  }
  if (request.method === "GET" && request.path === "/health") {
    response.json({ ready: true });
    return;
  }
  if (request.method !== "GET" || request.path !== "/otp" || typeof request.query.email !== "string") {
    response.sendStatus(400);
    return;
  }
  const email = request.query.email.toLowerCase();
  const code = deliveredCodes.get(email);
  if (!code) {
    response.sendStatus(404);
    return;
  }
  deliveredCodes.delete(email);
  response.json({ code });
});
app.setGlobalPrefix("api/v1");
applySecurityHeaders(app);
app.use(cookieParser());
app.useLogger(app.get(Logger));
app.enableShutdownHooks();
await app.listen(port, "127.0.0.1");
