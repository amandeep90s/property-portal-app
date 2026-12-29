import {
  changePasswordSchema,
  emailSchemaBody,
  loginSchema,
  loginWithCodeSchema,
  messageResponseSchema,
  registerSchema,
  resetPasswordSchema,
  sessionResponseSchema,
  tokenSchema,
  type EmailInput,
  type ChangePasswordInput,
  type LoginInput,
  type LoginWithCodeInput,
  type RegisterInput,
  type ResetPasswordInput,
  type TokenInput,
} from "@repo/contracts";
import type { ApiClient } from "./index.js";

function postJson(body: object): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function createAuthApi(client: ApiClient) {
  return {
    register(input: RegisterInput) {
      return client.request("/auth/register", messageResponseSchema, postJson(registerSchema.parse(input)));
    },
    verifyEmail(input: TokenInput) {
      return client.request("/auth/verify-email", messageResponseSchema, postJson(tokenSchema.parse(input)));
    },
    resendVerificationEmail(input: EmailInput) {
      return client.request("/auth/verify-email/resend", messageResponseSchema, postJson(emailSchemaBody.parse(input)));
    },
    login(input: LoginInput) {
      return client.request("/auth/login/code", messageResponseSchema, postJson(loginSchema.parse(input)));
    },
    loginWithCode(input: LoginWithCodeInput) {
      return client.request("/auth/login", sessionResponseSchema, postJson(loginWithCodeSchema.parse(input)));
    },
    getSession() {
      return client.request("/auth/refresh", sessionResponseSchema, {
        method: "POST",
      });
    },
    logout() {
      return client.request("/auth/logout", messageResponseSchema, {
        method: "POST",
      });
    },
    requestPasswordReset(input: EmailInput) {
      return client.request("/auth/forgot-password", messageResponseSchema, postJson(emailSchemaBody.parse(input)));
    },
    resetPassword(input: ResetPasswordInput) {
      return client.request("/auth/reset-password", messageResponseSchema, postJson(resetPasswordSchema.parse(input)));
    },
    changePassword(input: ChangePasswordInput) {
      return client.request(
        "/auth/change-password",
        messageResponseSchema,
        postJson(changePasswordSchema.parse(input)),
      );
    },
  };
}
