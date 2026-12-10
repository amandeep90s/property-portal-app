import "server-only";

import {
  adminDashboardResponseSchema,
  adminPrivacyRequestListResponseSchema,
  adminPrivacyRequestPatchResponseSchema,
  adminPrivacyRequestPatchSchema,
  adminPrivacyRequestQuerySchema,
  adminUserListResponseSchema,
  adminUserQuerySchema,
  privacyRequestIdSchema,
  type AdminPrivacyRequestPatch,
  type AdminPrivacyRequestQuery,
  type AdminUserQuery,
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
