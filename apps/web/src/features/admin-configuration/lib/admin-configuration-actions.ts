"use server";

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
  return runApiAction(() => createAdminPropertyType(adminPropertyTypeCreateSchema.parse(input)));
}

export async function updateAdminPropertyTypeAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminCatalogIdSchema.extend({ patch: adminPropertyTypePatchSchema }).parse(input);
    return updateAdminPropertyType(parsed.id, parsed.patch);
  });
}

export async function getAdminLocalitiesAction(input: unknown) {
  return runApiAction(() => getAdminLocalities(adminCatalogQuerySchema.parse(input)));
}

export async function createAdminLocalityAction(input: unknown) {
  return runApiAction(() => createAdminLocality(adminLocalityCreateSchema.parse(input)));
}

export async function updateAdminLocalityAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminCatalogIdSchema.extend({ patch: adminLocalityPatchSchema }).parse(input);
    return updateAdminLocality(parsed.id, parsed.patch);
  });
}

export async function getAdminServiceCategoriesAction(input: unknown) {
  return runApiAction(() => getAdminServiceCategories(adminServicesQuerySchema.parse(input)));
}

export async function createAdminServiceCategoryAction(input: unknown) {
  return runApiAction(() => createAdminServiceCategory(serviceCategoryAdminCreateSchema.parse(input)));
}

export async function updateAdminServiceCategoryAction(input: unknown) {
  return runApiAction(() => {
    const parsed = adminCatalogIdSchema.extend({ patch: serviceCategoryAdminPatchSchema }).parse(input);
    return updateAdminServiceCategory(parsed.id, parsed.patch);
  });
}
