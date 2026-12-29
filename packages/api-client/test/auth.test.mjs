import assert from "node:assert/strict";
import test from "node:test";
import { createAuthApi, createApiClient } from "../dist/index.js";

const session = {
  user: {
    id: "user-1",
    email: "person@example.com",
    roles: [],
    profile: null,
  },
};

test("auth API uses shared contracts, JSON requests, and cookie credentials", async () => {
  const requests = [];
  const client = createApiClient({
    baseUrl: "https://api.example.test/api/v1",
    fetcher: async (url, init) => {
      requests.push({ url: String(url), init });
      const data = String(url).endsWith("/auth/login") ? session : { message: "Accepted" };
      return new Response(
        JSON.stringify({
          data,
          meta: { requestId: "00000000-0000-4000-8000-000000000001" },
        }),
        { status: 200 },
      );
    },
  });
  const auth = createAuthApi(client);

  await auth.register({ email: "person@example.com", password: "Strong-password-1!" });
  await auth.verifyEmail({ token: "t".repeat(32) });
  await auth.resendVerificationEmail({ email: "person@example.com" });
  await auth.login({ email: "person@example.com", password: "password" });
  await auth.loginWithCode({ email: "person@example.com", password: "password", code: "123456" });
  await auth.requestPasswordReset({ email: "person@example.com" });
  await auth.resetPassword({
    token: "t".repeat(32),
    password: "Another-password-2!",
  });

  assert.deepEqual(
    requests.map(({ url }) => url),
    [
      "https://api.example.test/api/v1/auth/register",
      "https://api.example.test/api/v1/auth/verify-email",
      "https://api.example.test/api/v1/auth/verify-email/resend",
      "https://api.example.test/api/v1/auth/login/code",
      "https://api.example.test/api/v1/auth/login",
      "https://api.example.test/api/v1/auth/forgot-password",
      "https://api.example.test/api/v1/auth/reset-password",
    ],
  );
  assert.deepEqual(JSON.parse(requests[0].init.body), {
    email: "person@example.com",
    password: "Strong-password-1!",
  });
  assert.equal(requests[3].init.credentials, "include");
  assert.deepEqual(JSON.parse(requests[4].init.body), {
    email: "person@example.com",
    password: "password",
    code: "123456",
  });
});

test("auth API rejects invalid inputs before sending a request", async () => {
  let requestCount = 0;
  const auth = createAuthApi(
    createApiClient({
      baseUrl: "https://api.example.test/api/v1",
      fetcher: async () => {
        requestCount += 1;
        return new Response(null, { status: 500 });
      },
    }),
  );

  assert.throws(() => auth.register({ email: "not-an-email", password: "short" }));
  assert.throws(() => auth.loginWithCode({ email: "person@example.com", password: "password" }));
  assert.equal(requestCount, 0);
});
