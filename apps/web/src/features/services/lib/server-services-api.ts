import "server-only";

import {
  providerServiceEnquiryListResponseSchema,
  providerServiceEnquiryQuerySchema,
  providerServiceListResponseSchema,
  providerServiceResponseSchema,
  publicServiceListResponseSchema,
  publicServiceResponseSchema,
  serviceCategoryListResponseSchema,
  serviceCreateSchema,
  serviceEnquiryCreateSchema,
  serviceEnquiryResponseSchema,
  serviceIdSchema,
  serviceListQuerySchema,
  servicePageQuerySchema,
  serviceSubmitResponseSchema,
  serviceUpdateSchema,
} from "@repo/contracts";
import { publicCatalogCache, publicCatalogFetchOptions } from "@/lib/public-catalog-cache";
import { apiClient } from "@/lib/server-api-client";

export async function listPublicServiceCategories() {
  return apiClient.request(
    "services/categories",
    serviceCategoryListResponseSchema,
    publicCatalogFetchOptions(publicCatalogCache.serviceCategories),
  );
}

export async function listPublicServices(input: unknown) {
  const query = serviceListQuerySchema.parse({
    ...(typeof input === "object" && input ? input : {}),
    pageSize: 20,
  });
  const search = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  if (query.categoryId) search.set("categoryId", query.categoryId);
  if (query.localityId) search.set("localityId", query.localityId);
  return apiClient.request(`services?${search}`, publicServiceListResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getPublicService(id: string) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  return apiClient.request(`services/${encodeURIComponent(parsedId)}`, publicServiceResponseSchema, {
    credentials: "omit",
    cache: "no-store",
  });
}

export async function listProviderServiceEnquiries(input: unknown) {
  const query = providerServiceEnquiryQuerySchema.parse(input);
  const search = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return apiClient.request(`provider/service-enquiries?${search}`, providerServiceEnquiryListResponseSchema, {
    cache: "no-store",
  });
}

export async function createServiceEnquiry(id: string, input: unknown) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  const parsedInput = serviceEnquiryCreateSchema.parse(input);
  return apiClient.request(`services/${encodeURIComponent(parsedId)}/enquiries`, serviceEnquiryResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function listProviderServices(input: unknown) {
  const query = servicePageQuerySchema.parse(input);
  const search = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
  return apiClient.request(`provider/services?${search}`, providerServiceListResponseSchema, {
    cache: "no-store",
  });
}

export async function createProviderService(input: unknown) {
  const parsedInput = serviceCreateSchema.parse(input);
  return apiClient.request("provider/services", providerServiceResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function updateProviderService(id: string, input: unknown) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  const parsedInput = serviceUpdateSchema.parse(input);
  return apiClient.request(`provider/services/${encodeURIComponent(parsedId)}`, providerServiceResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function submitProviderService(id: string) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  return apiClient.request(`provider/services/${encodeURIComponent(parsedId)}/submit`, serviceSubmitResponseSchema, {
    method: "POST",
    cache: "no-store",
  });
}

export async function archiveProviderService(id: string) {
  const parsedId = serviceIdSchema.parse({ id }).id;
  return apiClient.request(`provider/services/${encodeURIComponent(parsedId)}`, serviceIdSchema, {
    method: "DELETE",
    cache: "no-store",
  });
}
