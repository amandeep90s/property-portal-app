import "server-only";

import {
  adminDashboardResponseSchema,
  adminPrivacyRequestListResponseSchema,
  type AdminPrivacyRequestPatch,
  adminPrivacyRequestPatchResponseSchema,
  adminPrivacyRequestPatchSchema,
  type AdminPrivacyRequestQuery,
  adminPrivacyRequestQuerySchema,
  adminUserIdSchema,
  adminUserListResponseSchema,
  type AdminUserQuery,
  adminUserQuerySchema,
  type AdminUserStatusPatch,
  adminUserStatusPatchSchema,
  adminUserStatusResponseSchema,
  privacyRequestIdSchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getAdminDashboard() {
  return apiClient.request("admin/dashboard", adminDashboardResponseSchema, {
    cache: "no-store",
  });
}

export async function getAdminUsers(query: AdminUserQuery) {
  const parsedQuery = adminUserQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
  });

  return apiClient.request(`admin/users?${search}`, adminUserListResponseSchema, {
    cache: "no-store",
  });
}

export async function updateAdminUserStatus(id: string, input: AdminUserStatusPatch) {
  const parsedId = adminUserIdSchema.parse({ id });
  const patch = adminUserStatusPatchSchema.parse(input);
  return apiClient.request(`admin/users/${parsedId.id}/status`, adminUserStatusResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
    cache: "no-store",
  });
}

export async function getAdminPrivacyRequests(query: AdminPrivacyRequestQuery) {
  const parsedQuery = adminPrivacyRequestQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsedQuery.page),
    pageSize: String(parsedQuery.pageSize),
    ...(parsedQuery.status ? { status: parsedQuery.status } : {}),
  });

  return apiClient.request(`admin/privacy-requests?${search}`, adminPrivacyRequestListResponseSchema, {
    cache: "no-store",
  });
}

export async function updateAdminPrivacyRequest(id: string, input: AdminPrivacyRequestPatch) {
  const parsedId = privacyRequestIdSchema.parse({ id });
  const parsedInput = adminPrivacyRequestPatchSchema.parse(input);

  return apiClient.request(`admin/privacy-requests/${parsedId.id}`, adminPrivacyRequestPatchResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}
