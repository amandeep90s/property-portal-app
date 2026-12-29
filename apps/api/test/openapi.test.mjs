import "reflect-metadata";

import { Test } from "@nestjs/testing";
import request from "supertest";

const { AppModule } = await import("@/app.module.js");
const { applySecurityHeaders } = await import("@/common/security-headers.js");
const { setupApiDocs } = await import("@/common/swagger/setup-api-docs.js");

test("serves documented routes, contracts, authentication and problem responses", async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api/v1");
  applySecurityHeaders(app);
  setupApiDocs(app);
  await app.init();
  try {
    const docsResponse = await request(app.getHttpServer()).get("/api/v1/docs").expect(200);
    expect(docsResponse.headers["x-powered-by"]).toBeUndefined();
    const csp = docsResponse.headers["content-security-policy"];
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("https:");
    const scriptDirective = csp.match(/(?:^|;\s*)script-src\s+([^;]+)/)?.[1];
    const nonce = scriptDirective?.match(/'nonce-([^']+)'/)?.[1];
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(nonce).toBeTruthy();
    expect(docsResponse.text).toContain(`<script nonce="${nonce}"`);
    expect(docsResponse.headers["x-content-type-options"]).toBe("nosniff");
    const { body: document } = await request(app.getHttpServer()).get("/api/v1/docs-json").expect(200);
    const routes = [
      ["get", "/api/v1"],
      ["get", "/api/v1/health/live"],
      ["get", "/api/v1/health/ready"],
      ["get", "/api/v1/goods/categories"],
      ["post", "/api/v1/goods/drafts"],
      ["get", "/api/v1/goods/drafts"],
      ["get", "/api/v1/goods/drafts/{id}"],
      ["patch", "/api/v1/goods/drafts/{id}"],
      ["delete", "/api/v1/goods/drafts/{id}"],
      ["get", "/api/v1/seller/goods/reviews"],
      ["post", "/api/v1/seller/goods/reviews/{id}/return-to-draft"],
      ["get", "/api/v1/seller/goods/listings"],
      ["post", "/api/v1/seller/goods/listings/{id}/lifecycle"],
      ["get", "/api/v1/admin/goods-duplicates"],
      ["post", "/api/v1/admin/goods-duplicates/resolve"],
      ["post", "/api/v1/goods/{id}/enquiries"],
      ["get", "/api/v1/seller/goods-enquiries"],
      ["patch", "/api/v1/seller/goods-enquiries/{id}/status"],
      ...[
        "register",
        "verify-email",
        "verify-email/resend",
        "login",
        "admin/login/code",
        "admin/login",
        "refresh",
        "logout",
        "forgot-password",
        "reset-password",
      ].map((path) => ["post", `/api/v1/auth/${path}`]),
      ["post", "/api/v1/phone-verification/submit"],
      ["get", "/api/v1/phone-verification/status"],
      ["get", "/api/v1/phone-verification/history"],
      ["post", "/api/v1/phone-verification/cancel"],
      ["get", "/api/v1/admin/phone-verifications"],
      ["get", "/api/v1/admin/phone-verifications/{id}"],
      ["post", "/api/v1/admin/phone-verifications/{id}/approve"],
      ["post", "/api/v1/admin/phone-verifications/{id}/reject"],
      ["get", "/api/v1/profiles/me"],
      ["get", "/api/v1/profiles/{username}"],
      ["put", "/api/v1/profiles/me"],
      ["patch", "/api/v1/profiles/me"],
      ["post", "/api/v1/profiles/me/capabilities"],
      ["delete", "/api/v1/profiles/me/capabilities"],
      ["get", "/api/v1/verifications/me"],
      ["post", "/api/v1/verifications/drafts"],
      ["post", "/api/v1/verifications/{id}/documents"],
      ["post", "/api/v1/verifications/{id}/submit"],
      ["get", "/api/v1/admin/access/me"],
      ["get", "/api/v1/admin/dashboard"],
      ["get", "/api/v1/admin/users"],
      ["patch", "/api/v1/admin/users/{id}/status"],
      ["post", "/api/v1/privacy-requests"],
      ["get", "/api/v1/privacy-requests/me"],
      ["get", "/api/v1/admin/privacy-requests"],
      ["patch", "/api/v1/admin/privacy-requests/{id}"],
      ["get", "/api/v1/admin/reports"],
      ["post", "/api/v1/admin/reports/{id}/resolve"],
      ["get", "/api/v1/admin/reviews"],
      ["patch", "/api/v1/admin/reviews/{id}/status"],
      ["get", "/api/v1/admin/listing-duplicate-candidates"],
      ["post", "/api/v1/admin/listing-duplicate-candidates/{id}/start-review"],
      ["post", "/api/v1/admin/listing-duplicate-candidates/{id}/resolve"],
      ["get", "/api/v1/admin/listing-duplicate-appeals"],
      ["post", "/api/v1/admin/listing-duplicate-appeals/{id}/resolve"],
      ["get", "/api/v1/seller/listing-duplicate-decisions"],
      ["get", "/api/v1/seller/listing-duplicate-appeals"],
      ["post", "/api/v1/listings/{id}/duplicate-appeals"],
      ["get", "/api/v1/admin/property-types"],
      ["post", "/api/v1/admin/property-types"],
      ["patch", "/api/v1/admin/property-types/{id}"],
      ["get", "/api/v1/admin/localities"],
      ["post", "/api/v1/admin/localities"],
      ["patch", "/api/v1/admin/localities/{id}"],
      ["get", "/api/v1/admin/verifications"],
      ...["start-review", "reject", "approve"].map((action) => ["post", `/api/v1/admin/verifications/{id}/${action}`]),
      ["get", "/api/v1/admin/verifications/{id}/documents"],
      ["post", "/api/v1/admin/verifications/{id}/documents/{documentId}/access"],
      ["get", "/api/v1/property-types"],
      ["get", "/api/v1/localities"],
      ["post", "/api/v1/listings/drafts"],
      ["get", "/api/v1/listings/drafts"],
      ["get", "/api/v1/listings/drafts/{id}"],
      ["patch", "/api/v1/listings/drafts/{id}"],
      ["delete", "/api/v1/listings/drafts/{id}"],
      ["get", "/api/v1/listings/drafts/{id}/details"],
      ["patch", "/api/v1/listings/drafts/{id}/details"],
      ["post", "/api/v1/listings/{slug}/enquiries"],
      ["get", "/api/v1/seller/enquiries"],
      ["patch", "/api/v1/seller/enquiries/{id}/status"],
      ["get", "/api/v1/saved-listings"],
      ["post", "/api/v1/saved-listings"],
      ["delete", "/api/v1/saved-listings/{listingId}"],
      ["get", "/api/v1/saved-searches"],
      ["post", "/api/v1/saved-searches"],
      ["patch", "/api/v1/saved-searches/{id}"],
      ["delete", "/api/v1/saved-searches/{id}"],
      ["post", "/api/v1/listings/{id}/viewing-requests"],
      ["get", "/api/v1/viewing-requests/me"],
      ["get", "/api/v1/seller/viewing-requests"],
      ["patch", "/api/v1/seller/viewing-requests/{id}"],
    ];
    for (const [method, path] of routes) {
      const operation = (document.paths[path] ?? document.paths[`${path}/`])?.[method];
      expect(operation).toBeDefined();
      expect(operation.summary).toBeTruthy();
      expect(operation.responses.default.content["application/problem+json"].schema.properties).toHaveProperty(
        "requestId",
      );
    }

    const capabilities = document.paths["/api/v1/profiles/me/capabilities"].post;
    const capabilityRemoval = document.paths["/api/v1/profiles/me/capabilities"].delete;
    expect(
      document.paths["/api/v1/admin/dashboard"].get.responses["200"].content["application/json"].schema.properties,
    ).toHaveProperty("data");
    expect(document.paths["/api/v1/listings/drafts/{id}"].delete.responses["204"].content).toBeUndefined();
    expect(capabilities.responses["201"].content["application/json"].schema.properties).toHaveProperty("data");
    expect(capabilities.responses["401"].content).toHaveProperty("application/problem+json");
    expect(capabilities.responses["400"].content).toHaveProperty("application/problem+json");
    expect(capabilities.security).toEqual(expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]));
    expect(capabilityRemoval.responses["200"].content["application/json"].schema.properties).toHaveProperty("data");
    expect(capabilityRemoval.responses).toHaveProperty("409");
    expect(capabilityRemoval.security).toEqual(
      expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]),
    );
    expect(document.paths["/api/v1/auth/logout"].post.security).toBeUndefined();
    expect(document.paths["/api/v1/auth/refresh"].post.security).toEqual([{ "refresh-token": [] }]);
    expect(document.paths["/api/v1/listings/{slug}/enquiries"].post.security).toBeUndefined();
    expect(document.paths["/api/v1/seller/enquiries"].get.security).toEqual(
      expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]),
    );
    for (const [path, method] of [
      ["/api/v1/saved-listings", "get"],
      ["/api/v1/saved-listings", "post"],
      ["/api/v1/saved-listings/{listingId}", "delete"],
      ["/api/v1/saved-searches", "get"],
      ["/api/v1/saved-searches", "post"],
      ["/api/v1/saved-searches/{id}", "patch"],
      ["/api/v1/saved-searches/{id}", "delete"],
      ["/api/v1/listings/{id}/viewing-requests", "post"],
      ["/api/v1/viewing-requests/me", "get"],
      ["/api/v1/seller/viewing-requests", "get"],
      ["/api/v1/seller/viewing-requests/{id}", "patch"],
    ]) {
      expect(document.paths[path][method].security).toEqual(
        expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]),
      );
    }
    expect(document.paths["/api/v1/saved-listings/{listingId}"].delete.responses["204"].content).toBeUndefined();
    expect(document.paths["/api/v1/saved-searches/{id}"].delete.responses["204"].content).toBeUndefined();
    expect(document.paths["/api/v1/privacy-requests"].post.security).toEqual(
      expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]),
    );
    expect(document.paths["/api/v1/admin/privacy-requests"].get.security).toEqual(
      expect.arrayContaining([{ "access-token": [] }, { "access-bearer": [] }]),
    );

    const upload = document.paths["/api/v1/verifications/{id}/documents"].post;
    const multipart = upload.requestBody.content["multipart/form-data"].schema;
    expect(multipart.properties.file).toMatchObject({ type: "string", format: "binary" });
    expect(multipart.required).toEqual(expect.arrayContaining(["file", "documentType"]));
    const localities = document.paths["/api/v1/localities"].get.parameters;
    expect(localities).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "cityName", in: "query", required: true }),
        expect.objectContaining({ name: "page", in: "query", required: false }),
      ]),
    );
  } finally {
    await app.close();
  }
});
