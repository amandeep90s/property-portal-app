import assert from "node:assert/strict";
import test from "node:test";
import { messageResponseSchema } from "@repo/contracts";
import { ApiClientError, createApiClient } from "../dist/index.js";

const requestId = "01953d32-62b9-7a52-97df-d76a72b6c0d2";

test("unwraps a successful response and validates its payload", async () => {
  let requestedUrl;
  let requestedInit;
  const api = createApiClient({
    baseUrl: "https://api.example.test/api/v1/",
    fetcher: async (url, init) => {
      requestedUrl = String(url);
      requestedInit = init;
      return new Response(
        JSON.stringify({ data: { message: "Accepted" }, meta: { requestId } }),
        {
          status: 202,
          headers: {
            "content-type": "application/json",
            "x-request-id": requestId,
          },
        },
      );
    },
  });

  const result = await api.request("/auth/register", messageResponseSchema, {
    method: "POST",
  });

  assert.deepEqual(result, { message: "Accepted" });
  assert.equal(requestedUrl, "https://api.example.test/api/v1/auth/register");
  assert.equal(requestedInit.credentials, "include");
  assert.equal(
    requestedInit.headers.get("Accept"),
    "application/json, application/problem+json",
  );
});

test("throws a typed error from a Problem Details response", async () => {
  const problem = {
    type: "about:blank",
    title: "Bad Request",
    status: 400,
    detail: "Validation failed",
    instance: "/api/v1/auth/register",
    requestId,
    errors: [{ path: "email", message: "Invalid email" }],
  };
  const api = createApiClient({
    baseUrl: "https://api.example.test/api/v1",
    fetcher: async () =>
      new Response(JSON.stringify(problem), {
        status: 400,
        headers: {
          "content-type": "application/problem+json",
          "x-request-id": requestId,
        },
      }),
  });

  await assert.rejects(
    api.request("/auth/register", messageResponseSchema),
    (error) => {
      assert.ok(error instanceof ApiClientError);
      assert.equal(error.status, 400);
      assert.equal(error.message, "Validation failed");
      assert.equal(error.requestId, requestId);
      assert.deepEqual(error.problem.errors, [
        { path: "email", message: "Invalid email" },
      ]);
      return true;
    },
  );
});

test("rejects a malformed success envelope", async () => {
  const api = createApiClient({
    baseUrl: "https://api.example.test/api/v1",
    fetcher: async () =>
      new Response(JSON.stringify({ message: "Accepted" }), { status: 200 }),
  });

  await assert.rejects(
    api.request("/auth/register", messageResponseSchema),
    (error) =>
      error instanceof ApiClientError && /did not match/.test(error.message),
  );
});

test("supports bodyless 204 operations", async () => {
  const api = createApiClient({
    baseUrl: "https://api.example.test/api/v1",
    fetcher: async () => new Response(null, { status: 204 }),
  });

  await assert.doesNotReject(
    api.requestNoContent("/resource", { method: "DELETE" }),
  );
});
