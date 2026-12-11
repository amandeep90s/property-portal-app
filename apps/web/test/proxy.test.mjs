import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { createRequire, registerHooks } from "node:module";
import test from "node:test";
import { pathToFileURL } from "node:url";

globalThis.AsyncLocalStorage ??= AsyncLocalStorage;

const require = createRequire(import.meta.url);
const nextServerUrl = pathToFileURL(require.resolve("next/server")).href;
const { NextRequest } = require("next/server");
const { unstable_doesMiddlewareMatch } = require("next/experimental/testing/server");

// Next's extensionless server entrypoint needs CommonJS resolution when
// importing TypeScript directly in Node rather than through the Next bundler.
registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(specifier === "next/server" ? nextServerUrl : specifier, context);
  },
});
const { config, proxy } = await import("../src/proxy.ts");

test("proxy matches protected routes but leaves public and sign-in routes accessible", () => {
  for (const url of [
    "/dashboard",
    "/account",
    "/account/settings",
    "/account/privacy-requests",
    "/saved-listings",
    "/saved-searches",
    "/viewing-requests",
    "/seller/listings/new",
    "/seller/onboarding",
    "/provider/service-enquiries",
    "/admin",
    "/admin/support",
    "/admin/configuration",
    "/admin/listings/example",
    "/admin/login-other",
  ]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, url }), true, url);
  }
  for (const url of ["/", "/login", "/register", "/admin/login", "/admin/login/", "/privacy-policy", "/api/auth"]) {
    assert.equal(unstable_doesMiddlewareMatch({ config, url }), false, url);
  }
});

test("signed-out requests redirect to the matching sign-in page without retaining query parameters", () => {
  for (const [path, destination] of [
    ["/account/settings?next=https://example.test", "/login"],
    ["/seller/listings", "/login"],
    ["/provider/service-enquiries", "/login"],
    ["/admin", "/admin/login"],
    ["/admin/support", "/admin/login"],
  ]) {
    const response = proxy(new NextRequest(`http://localhost:3000${path}`));
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), `http://localhost:3000${destination}`);
  }
});

test("proxy allows access or refresh cookies so access expiry can resume through the API", () => {
  for (const cookie of ["property_access=access", "property_refresh=refresh"]) {
    const response = proxy(
      new NextRequest("http://localhost:3000/admin", {
        headers: { cookie },
      }),
    );
    assert.equal(response.headers.get("location"), null);
    assert.equal(response.headers.get("x-middleware-next"), "1");
  }
  const response = proxy(
    new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: "property_access=; property_refresh=; locale=en" },
    }),
  );
  assert.equal(response.headers.get("location"), "http://localhost:3000/login");
});
