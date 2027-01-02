"use server";

import { updateTag } from "next/cache";

import {
  adminCatalogIdSchema,
  adminCatalogQuerySchema,
  adminLocalityCreateSchema,
  adminLocalityPatchSchema,
  adminPropertyTypeCreateSchema,
  adminPropertyTypePatchSchema,
  adminServicesQuerySchema,
  serviceCategoryAdminCreateSchema,
  serviceCategoryAdminPatchSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";
import { publicCatalogCache } from "@/lib/public-catalog-cache";

import {
  createAdminLocality,
  createAdminPropertyType,
  createAdminServiceCategory,
  getAdminLocalities,
  getAdminPropertyTypes,
  getAdminServiceCategories,
  updateAdminLocality,
  updateAdminPropertyType,
  updateAdminServiceCategory,
} from "./server-admin-configuration-api";

export async function getAdminPropertyTypesAction(input: unknown) {
  return runApiAction(() => getAdminPropertyTypes(adminCatalogQuerySchema.parse(input)));
}

export async function createAdminPropertyTypeAction(input: unknown) {
  return runApiAction(async () => {
    const result = await createAdminPropertyType(adminPropertyTypeCreateSchema.parse(input));
    updateTag(publicCatalogCache.propertyTypes.tag);
    return result;
  });
}

export async function updateAdminPropertyTypeAction(input: unknown) {
  return runApiAction(async () => {
    const parsed = adminCatalogIdSchema.extend({ patch: adminPropertyTypePatchSchema }).parse(input);
    const result = await updateAdminPropertyType(parsed.id, parsed.patch);
    updateTag(publicCatalogCache.propertyTypes.tag);
    return result;
  });
}

export async function getAdminLocalitiesAction(input: unknown) {
  return runApiAction(() => getAdminLocalities(adminCatalogQuerySchema.parse(input)));
}

export async function createAdminLocalityAction(input: unknown) {
  return runApiAction(async () => {
    const result = await createAdminLocality(adminLocalityCreateSchema.parse(input));
    updateTag(publicCatalogCache.localities.tag);
    return result;
  });
}

export async function updateAdminLocalityAction(input: unknown) {
  return runApiAction(async () => {
    const parsed = adminCatalogIdSchema.extend({ patch: adminLocalityPatchSchema }).parse(input);
    const result = await updateAdminLocality(parsed.id, parsed.patch);
    updateTag(publicCatalogCache.localities.tag);
    return result;
  });
}

export async function getAdminServiceCategoriesAction(input: unknown) {
  return runApiAction(() => getAdminServiceCategories(adminServicesQuerySchema.parse(input)));
}

export async function createAdminServiceCategoryAction(input: unknown) {
  return runApiAction(async () => {
    const result = await createAdminServiceCategory(serviceCategoryAdminCreateSchema.parse(input));
    updateTag(publicCatalogCache.serviceCategories.tag);
    return result;
  });
}

export async function updateAdminServiceCategoryAction(input: unknown) {
  return runApiAction(async () => {
    const parsed = adminCatalogIdSchema.extend({ patch: serviceCategoryAdminPatchSchema }).parse(input);
    const result = await updateAdminServiceCategory(parsed.id, parsed.patch);
    updateTag(publicCatalogCache.serviceCategories.tag);
    return result;
  });
}
