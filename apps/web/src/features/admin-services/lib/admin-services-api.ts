"use client";

import type { AdminServiceDecision, AdminServicesQuery } from "@repo/contracts";
import { unwrapApiAction } from "@/lib/api-action-result";

import { decideAdminServiceAction, getAdminServicesAction } from "./admin-services-actions";

export const adminServicesApi = {
  getQueue: async (query: AdminServicesQuery) => unwrapApiAction(await getAdminServicesAction(query)),
  decide: async (id: string, decision: AdminServiceDecision) =>
    unwrapApiAction(await decideAdminServiceAction({ id, decision })),
};
