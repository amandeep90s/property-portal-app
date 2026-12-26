"use client";

import type {
  AdminCatalogQuery,
  AdminLocalityCreate,
  AdminLocalityPatch,
  AdminPropertyTypeCreate,
  AdminPropertyTypePatch,
  AdminServicesQuery,
  ServiceCategoryAdminCreate,
  ServiceCategoryAdminPatch,
} from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createAdminLocalityAction,
  createAdminPropertyTypeAction,
  createAdminServiceCategoryAction,
  getAdminLocalitiesAction,
  getAdminPropertyTypesAction,
  getAdminServiceCategoriesAction,
  updateAdminLocalityAction,
  updateAdminPropertyTypeAction,
  updateAdminServiceCategoryAction,
} from "./admin-configuration-actions";

export const adminConfigurationApi = {
  getPropertyTypes: async (query: AdminCatalogQuery) => unwrapApiAction(await getAdminPropertyTypesAction(query)),
  createPropertyType: async (input: AdminPropertyTypeCreate) =>
    unwrapApiAction(await createAdminPropertyTypeAction(input)),
  updatePropertyType: async (id: string, patch: AdminPropertyTypePatch) =>
    unwrapApiAction(await updateAdminPropertyTypeAction({ id, patch })),
  getLocalities: async (query: AdminCatalogQuery) => unwrapApiAction(await getAdminLocalitiesAction(query)),
  createLocality: async (input: AdminLocalityCreate) => unwrapApiAction(await createAdminLocalityAction(input)),
  updateLocality: async (id: string, patch: AdminLocalityPatch) =>
    unwrapApiAction(await updateAdminLocalityAction({ id, patch })),
  getServiceCategories: async (query: AdminServicesQuery) =>
    unwrapApiAction(await getAdminServiceCategoriesAction(query)),
  createServiceCategory: async (input: ServiceCategoryAdminCreate) =>
    unwrapApiAction(await createAdminServiceCategoryAction(input)),
  updateServiceCategory: async (id: string, patch: ServiceCategoryAdminPatch) =>
    unwrapApiAction(await updateAdminServiceCategoryAction({ id, patch })),
};
