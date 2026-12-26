import assert from "node:assert/strict";
import test from "node:test";
import { createAdminAuthApi, createApiClient } from "../dist/index.js";

const session = {
  user: {
    id: "admin-1",
    email: "admin@example.com",
    roles: ["ADMIN"],
    profile: null,
  },
};

const access = {
  grants: [
    {
      permission: "USER_SUPPORT",
      scopeType: "GLOBAL",
      expiresAt: null,
    },
  ],
};

test("admin auth API requests email codes, logs in, and accesses grants", async () => {
  const requests = [];
  const client = createApiClient({
    baseUrl: "https://api.example.test/api/v1",
    fetcher: async (url, init) => {
      requests.push({ url: String(url), init });
      const data =
        String(url).endsWith("/auth/admin/login") ||
        String(url).endsWith("/auth/admin/session")
          ? session
          : String(url).endsWith("/admin/access/me")
            ? access
            : { message: "Signed out." };
      return new Response(
        JSON.stringify({
          data,
          meta: { requestId: "00000000-0000-4000-8000-000000000001" },
        }),
        { status: 200 },
      );
    },
  });
  const adminAuth = createAdminAuthApi(client);

  await adminAuth.requestCode({
    email: "admin@example.com",
    password: "admin-password",
  });
  await adminAuth.login({
    email: "admin@example.com",
    password: "admin-password",
    code: "123456",
  });
  await adminAuth.getAccess();
  assert.deepEqual(await adminAuth.getSession(), session);
  await adminAuth.changePassword({
    currentPassword: "admin-password",
    newPassword: "Strong-password-123!",
  });
  await adminAuth.logout();

  assert.deepEqual(
    requests.map(({ url }) => url),
    [
      "https://api.example.test/api/v1/auth/admin/login/code",
      "https://api.example.test/api/v1/auth/admin/login",
      "https://api.example.test/api/v1/admin/access/me",
      "https://api.example.test/api/v1/auth/admin/session",
      "https://api.example.test/api/v1/auth/change-password",
      "https://api.example.test/api/v1/auth/logout",
    ],
  );
  assert.deepEqual(JSON.parse(requests[1].init.body), {
    email: "admin@example.com",
    password: "admin-password",
    code: "123456",
  });
  assert.equal(requests[0].init.credentials, "include");
  assert.equal(requests[2].init.cache, "no-store");
  assert.equal(requests[3].init.cache, "no-store");
  assert.deepEqual(JSON.parse(requests[4].init.body), {
    currentPassword: "admin-password",
    newPassword: "Strong-password-123!",
  });
});

test("admin auth API rejects malformed email codes before sending a request", async () => {
  let requestCount = 0;
  const adminAuth = createAdminAuthApi(
    createApiClient({
      baseUrl: "https://api.example.test/api/v1",
      fetcher: async () => {
        requestCount += 1;
        return new Response(null, { status: 500 });
      },
    }),
  );

  assert.throws(() =>
    adminAuth.login({
      email: "admin@example.com",
      password: "admin-password",
      code: "123",
    }),
  );
  assert.equal(requestCount, 0);
});
