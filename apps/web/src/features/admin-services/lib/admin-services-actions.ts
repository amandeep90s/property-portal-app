"use server";

import { adminServiceDecisionSchema, adminServicesQuerySchema, serviceIdSchema } from "@repo/contracts";
import { runApiAction } from "@/lib/api-action-result";

import { decideAdminService, getAdminServices } from "./server-admin-services-api";

export async function getAdminServicesAction(input: unknown) {
  return runApiAction(() => getAdminServices(adminServicesQuerySchema.parse(input)));
}

export async function decideAdminServiceAction(input: unknown) {
  return runApiAction(() => {
    const parsed = serviceIdSchema.extend({ decision: adminServiceDecisionSchema }).parse(input);
    return decideAdminService(parsed.id, parsed.decision);
  });
}
