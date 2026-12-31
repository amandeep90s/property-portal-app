"use client";

import type { AdminTickerCampaignCreate, AdminTickerCampaignPatch, AdminTickerCampaignQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  createAdminTickerCampaignAction,
  deleteAdminTickerCampaignAction,
  getAdminTickerCampaignsAction,
  updateAdminTickerCampaignAction,
} from "./admin-ticker-campaigns-actions";

export const adminTickerCampaignsApi = {
  list: async (query: AdminTickerCampaignQuery) => unwrapApiAction(await getAdminTickerCampaignsAction(query)),
  create: async (input: AdminTickerCampaignCreate) => unwrapApiAction(await createAdminTickerCampaignAction(input)),
  update: async (id: string, patch: AdminTickerCampaignPatch) =>
    unwrapApiAction(await updateAdminTickerCampaignAction({ id, patch })),
  delete: async (id: string) => unwrapApiAction(await deleteAdminTickerCampaignAction({ id })),
};
