"use server";

import { runApiAction } from "@/lib/api-action-result";

import {
  archiveProviderService,
  createProviderService,
  createServiceEnquiry,
  listProviderServiceEnquiries,
  listProviderServices,
  listPublicServiceCategories,
  listPublicServices,
  submitProviderService,
  updateProviderService,
} from "./server-services-api";

export async function listProviderServiceEnquiriesAction(input: unknown) {
  return runApiAction(() => listProviderServiceEnquiries(input));
}

export async function listPublicServicesAction(input: unknown) {
  return runApiAction(() => listPublicServices(input));
}

export async function listPublicServiceCategoriesAction() {
  return runApiAction(() => listPublicServiceCategories());
}

export async function createServiceEnquiryAction(id: unknown, input: unknown) {
  return runApiAction(() => createServiceEnquiry(typeof id === "string" ? id : "", input));
}

export async function listProviderServicesAction(input: unknown) {
  return runApiAction(() => listProviderServices(input));
}

export async function createProviderServiceAction(input: unknown) {
  return runApiAction(() => createProviderService(input));
}

export async function updateProviderServiceAction(id: unknown, input: unknown) {
  return runApiAction(() => updateProviderService(typeof id === "string" ? id : "", input));
}

export async function submitProviderServiceAction(id: unknown) {
  return runApiAction(() => submitProviderService(typeof id === "string" ? id : ""));
}

export async function archiveProviderServiceAction(id: unknown) {
  return runApiAction(() => archiveProviderService(typeof id === "string" ? id : ""));
}
