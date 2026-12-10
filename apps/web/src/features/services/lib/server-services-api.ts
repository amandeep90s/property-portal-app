import "server-only";

import {
  providerServiceEnquiryListResponseSchema,
  providerServiceEnquiryQuerySchema,
  publicServiceListResponseSchema,
  publicServiceResponseSchema,
  serviceIdSchema,
  serviceListQuerySchema,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

export async function listPublicServices(page: number) {
  const query = serviceListQuerySchema.parse({ page, pageSize: 20 });
  const search = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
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
  const search = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
  return apiClient.request(`provider/service-enquiries?${search}`, providerServiceEnquiryListResponseSchema, {
    cache: "no-store",
  });
}
