"use server";

import {
  adminTickerCampaignCreateSchema,
  adminTickerCampaignPatchSchema,
  adminTickerCampaignQuerySchema,
  tickerCampaignIdSchema,
} from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import {
  createAdminTickerCampaign,
  deleteAdminTickerCampaign,
  getAdminTickerCampaigns,
  updateAdminTickerCampaign,
} from "./server-admin-ticker-campaigns-api";

export async function getAdminTickerCampaignsAction(input: unknown) {
  return runApiAction(() => getAdminTickerCampaigns(adminTickerCampaignQuerySchema.parse(input)));
}

export async function createAdminTickerCampaignAction(input: unknown) {
  return runApiAction(() => createAdminTickerCampaign(adminTickerCampaignCreateSchema.parse(input)));
}

export async function updateAdminTickerCampaignAction(input: unknown) {
  return runApiAction(() => {
    const parsed = tickerCampaignIdSchema.extend({ patch: adminTickerCampaignPatchSchema }).parse(input);
    return updateAdminTickerCampaign(parsed.id, parsed.patch);
  });
}

export async function deleteAdminTickerCampaignAction(input: unknown) {
  return runApiAction(() => {
    const parsed = tickerCampaignIdSchema.parse(input);
    return deleteAdminTickerCampaign(parsed.id);
  });
}
