import {
  adminAccessResponseSchema,
  adminLoginSchema,
  adminRefreshSchema,
  loginSchema,
  messageResponseSchema,
  sessionResponseSchema,
  type AdminLoginInput,
  type AdminRefreshInput,
  type LoginInput,
} from "@repo/contracts";
import type { ApiClient } from "./index.js";

function postJson(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function createAdminAuthApi(client: ApiClient) {
  return {
    requestCode(input: LoginInput) {
      return client.request(
        "/auth/admin/login/code",
        messageResponseSchema,
        postJson(loginSchema.parse(input)),
      );
    },
    login(input: AdminLoginInput) {
      return client.request(
        "/auth/admin/login",
        sessionResponseSchema,
        postJson(adminLoginSchema.parse(input)),
      );
    },
    refresh(input: AdminRefreshInput) {
      return client.request(
        "/auth/admin/refresh",
        sessionResponseSchema,
        postJson(adminRefreshSchema.parse(input)),
      );
    },
    getAccess() {
      return client.request("/admin/access/me", adminAccessResponseSchema, {
        cache: "no-store",
      });
    },
    logout() {
      return client.request("/auth/logout", messageResponseSchema, {
        method: "POST",
      });
    },
  };
}
