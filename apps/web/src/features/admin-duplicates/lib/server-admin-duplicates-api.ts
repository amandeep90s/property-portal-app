import "server-only";

import {
  duplicateAppealListResponseSchema,
  duplicateAppealDecisionSchema,
  duplicateAppealQuerySchema,
  duplicateAppealResponseSchema,
  duplicateCandidateDecisionResponseSchema,
  duplicateCandidateDecisionSchema,
  duplicateCandidateListResponseSchema,
  duplicateCandidateComparisonResponseSchema,
  duplicateCandidateImagesResponseSchema,
  duplicateCandidateQuerySchema,
  duplicateIdSchema,
  duplicateListingReviewResponseSchema,
  duplicateStartReviewSchema,
  type DuplicateAppealDecision,
  type DuplicateAppealQuery,
  type DuplicateCandidateDecision,
  type DuplicateCandidateQuery,
  type DuplicateStartReview,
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

export async function getDuplicateComparison(id: unknown) {
  const parsed = duplicateIdSchema.parse({ id });
  return apiClient.request(
    `admin/listing-duplicate-candidates/${encodeURIComponent(parsed.id)}/comparison`,
    duplicateCandidateComparisonResponseSchema,
    { cache: "no-store" },
  );
}

export async function getDuplicateImages(id: unknown) {
  const parsed = duplicateIdSchema.parse({ id });
  return apiClient.request(
    `admin/listing-duplicate-candidates/${encodeURIComponent(parsed.id)}/images`,
    duplicateCandidateImagesResponseSchema,
    { cache: "no-store" },
  );
}

export async function startDuplicateReview(id: string, input: DuplicateStartReview) {
  const parsedId = duplicateIdSchema.parse({ id });
  const body = duplicateStartReviewSchema.parse(input);
  return apiClient.request(
    `admin/listing-duplicate-candidates/${encodeURIComponent(parsedId.id)}/start-review`,
    duplicateListingReviewResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
}

export async function resolveDuplicateCandidate(id: string, input: DuplicateCandidateDecision) {
  const parsedId = duplicateIdSchema.parse({ id });
  const body = duplicateCandidateDecisionSchema.parse(input);
  return apiClient.request(
    `admin/listing-duplicate-candidates/${encodeURIComponent(parsedId.id)}/resolve`,
    duplicateCandidateDecisionResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
}

export async function resolveDuplicateAppeal(id: string, input: DuplicateAppealDecision) {
  const parsedId = duplicateIdSchema.parse({ id });
  const body = duplicateAppealDecisionSchema.parse(input);
  return apiClient.request(
    `admin/listing-duplicate-appeals/${encodeURIComponent(parsedId.id)}/resolve`,
    duplicateAppealResponseSchema,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    },
  );
}
