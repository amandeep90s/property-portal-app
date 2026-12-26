"use client";

import { unwrapApiAction } from "@/lib/api-action-result";

import {
  archiveProviderServiceAction,
  createProviderServiceAction,
  createServiceEnquiryAction,
  listProviderServicesAction,
  listPublicServiceCategoriesAction,
  listPublicServicesAction,
  submitProviderServiceAction,
  updateProviderServiceAction,
} from "./service-actions";

export const serviceApi = {
  listPublic: async (input: unknown) => unwrapApiAction(await listPublicServicesAction(input)),
  listCategories: async () => unwrapApiAction(await listPublicServiceCategoriesAction()),
  createEnquiry: async (id: string, input: unknown) => unwrapApiAction(await createServiceEnquiryAction(id, input)),
  listProviderServices: async (input: unknown) => unwrapApiAction(await listProviderServicesAction(input)),
  createProviderService: async (input: unknown) => unwrapApiAction(await createProviderServiceAction(input)),
  updateProviderService: async (id: string, input: unknown) =>
    unwrapApiAction(await updateProviderServiceAction(id, input)),
  submitProviderService: async (id: string) => unwrapApiAction(await submitProviderServiceAction(id)),
  archiveProviderService: async (id: string) => unwrapApiAction(await archiveProviderServiceAction(id)),
};
