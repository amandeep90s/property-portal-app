import "server-only";

import {
  adminCatalogIdSchema,
  adminCatalogQuerySchema,
  adminLocalityCreateSchema,
  adminLocalityListResponseSchema,
  adminLocalityPatchSchema,
  adminLocalityResponseSchema,
  adminPropertyTypeCreateSchema,
  adminPropertyTypeListResponseSchema,
  adminPropertyTypePatchSchema,
  adminPropertyTypeResponseSchema,
  adminServicesQuerySchema,
  serviceCategoryAdminCreateSchema,
  serviceCategoryAdminListResponseSchema,
  serviceCategoryAdminPatchSchema,
  serviceCategoryAdminResponseSchema,
  type AdminCatalogQuery,
  type AdminLocalityCreate,
  type AdminLocalityPatch,
  type AdminPropertyTypeCreate,
  type AdminPropertyTypePatch,
  type AdminServicesQuery,
  type ServiceCategoryAdminCreate,
  type ServiceCategoryAdminPatch,
} from "@repo/contracts";
import { apiClient } from "@/lib/server-api-client";

function pageQuery(query: AdminCatalogQuery | AdminServicesQuery) {
  return new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  });
}

export async function getAdminPropertyTypes(query: AdminCatalogQuery) {
  const parsedQuery = adminCatalogQuerySchema.parse(query);
  return apiClient.request(`admin/property-types?${pageQuery(parsedQuery)}`, adminPropertyTypeListResponseSchema, {
    cache: "no-store",
  });
}

export async function createAdminPropertyType(input: AdminPropertyTypeCreate) {
  const parsedInput = adminPropertyTypeCreateSchema.parse(input);
  return apiClient.request("admin/property-types", adminPropertyTypeResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function updateAdminPropertyType(id: string, patch: AdminPropertyTypePatch) {
  const parsedId = adminCatalogIdSchema.parse({ id });
  const parsedPatch = adminPropertyTypePatchSchema.parse(patch);
  return apiClient.request(`admin/property-types/${parsedId.id}`, adminPropertyTypeResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedPatch),
    cache: "no-store",
  });
}

export async function getAdminLocalities(query: AdminCatalogQuery) {
  const parsedQuery = adminCatalogQuerySchema.parse(query);
  return apiClient.request(`admin/localities?${pageQuery(parsedQuery)}`, adminLocalityListResponseSchema, {
    cache: "no-store",
  });
}

export async function createAdminLocality(input: AdminLocalityCreate) {
  const parsedInput = adminLocalityCreateSchema.parse(input);
  return apiClient.request("admin/localities", adminLocalityResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function updateAdminLocality(id: string, patch: AdminLocalityPatch) {
  const parsedId = adminCatalogIdSchema.parse({ id });
  const parsedPatch = adminLocalityPatchSchema.parse(patch);
  return apiClient.request(`admin/localities/${parsedId.id}`, adminLocalityResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedPatch),
    cache: "no-store",
  });
}

export async function getAdminServiceCategories(query: AdminServicesQuery) {
  const parsedQuery = adminServicesQuerySchema.parse(query);
  return apiClient.request(
    `admin/service-categories?${pageQuery(parsedQuery)}`,
    serviceCategoryAdminListResponseSchema,
    { cache: "no-store" },
  );
}

export async function createAdminServiceCategory(input: ServiceCategoryAdminCreate) {
  const parsedInput = serviceCategoryAdminCreateSchema.parse(input);
  return apiClient.request("admin/service-categories", serviceCategoryAdminResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedInput),
    cache: "no-store",
  });
}

export async function updateAdminServiceCategory(id: string, patch: ServiceCategoryAdminPatch) {
  const parsedId = adminCatalogIdSchema.parse({ id });
  const parsedPatch = serviceCategoryAdminPatchSchema.parse(patch);
  return apiClient.request(`admin/service-categories/${parsedId.id}`, serviceCategoryAdminResponseSchema, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(parsedPatch),
    cache: "no-store",
  });
}
