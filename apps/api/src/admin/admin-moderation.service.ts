import { Injectable } from "@nestjs/common";

import type {
  AdminReportListResponse,
  AdminReportQuery,
  AdminReportResolution,
  AdminReviewListResponse,
  AdminReviewQuery,
  AdminReviewStatus,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminModerationRepository } from "@/admin/repositories/prisma-admin-moderation.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminModerationService {
  constructor(private readonly repository: PrismaAdminModerationRepository) {}

  async listReviews(principal: AuthPrincipal, query: AdminReviewQuery): Promise<AdminReviewListResponse> {
    const rows = await this.repository.listReviews(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async listReports(principal: AuthPrincipal, query: AdminReportQuery): Promise<AdminReportListResponse> {
    const rows = await this.repository.listReports(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  changeReview(principal: AuthPrincipal, id: string, input: AdminReviewStatus) {
    return this.repository.changeReview(requireAdminPrincipal(principal), id, input);
  }

  resolveReport(principal: AuthPrincipal, id: string, input: AdminReportResolution) {
    return this.repository.resolveReport(requireAdminPrincipal(principal), id, input);
  }
}
