import "server-only";

import {
  duplicateAppealListResponseSchema,
  duplicateAppealQuerySchema,
  duplicateCandidateListResponseSchema,
  duplicateCandidateQuerySchema,
  type DuplicateAppealQuery,
  type DuplicateCandidateQuery,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function getDuplicateCandidates(query: DuplicateCandidateQuery) {
  const parsed = duplicateCandidateQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
    ...(parsed.status ? { status: parsed.status } : {}),
  });
  return apiClient.request(`admin/listing-duplicate-candidates?${search}`, duplicateCandidateListResponseSchema, {
    cache: "no-store",
  });
}

export async function getDuplicateAppeals(query: DuplicateAppealQuery) {
  const parsed = duplicateAppealQuerySchema.parse(query);
  const search = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
    ...(parsed.status ? { status: parsed.status } : {}),
  });
  return apiClient.request(`admin/listing-duplicate-appeals?${search}`, duplicateAppealListResponseSchema, {
    cache: "no-store",
  });
}
