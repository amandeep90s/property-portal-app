import {
  adminAccessResponseSchema,
  adminLoginSchema,
  adminRefreshSchema,
  changePasswordSchema,
  loginSchema,
  messageResponseSchema,
  sessionResponseSchema,
  type AdminLoginInput,
  type AdminRefreshInput,
  type ChangePasswordInput,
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
    getSession() {
      return client.request("/auth/admin/session", sessionResponseSchema, {
        cache: "no-store",
      });
    },
    changePassword(input: ChangePasswordInput) {
      return client.request(
        "/auth/change-password",
        messageResponseSchema,
        postJson(changePasswordSchema.parse(input)),
      );
    },
    logout() {
      return client.request("/auth/logout", messageResponseSchema, {
        method: "POST",
      });
    },
  };
}
