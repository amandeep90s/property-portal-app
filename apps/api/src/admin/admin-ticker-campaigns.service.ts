import { Injectable } from "@nestjs/common";

import {
  type AdminTickerCampaignCreate,
  type AdminTickerCampaignPatch,
  type AdminTickerCampaignQuery,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminTickerCampaignsRepository } from "@/admin/repositories/prisma-admin-ticker-campaigns.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminTickerCampaignsService {
  constructor(private readonly repository: PrismaAdminTickerCampaignsRepository) {}

  async list(principal: AuthPrincipal, query: AdminTickerCampaignQuery) {
    const rows = await this.repository.list(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  create(principal: AuthPrincipal, input: AdminTickerCampaignCreate) {
    return this.repository.create(requireAdminPrincipal(principal), input);
  }

  update(principal: AuthPrincipal, id: string, patch: AdminTickerCampaignPatch) {
    return this.repository.update(requireAdminPrincipal(principal), id, patch);
  }

  delete(principal: AuthPrincipal, id: string) {
    return this.repository.delete(requireAdminPrincipal(principal), id);
  }
}
