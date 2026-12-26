import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type {
  AdminVerificationDecisionResponse,
  AdminVerificationQueueQuery,
  AdminVerificationQueueResponse,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminVerificationsService {
  constructor(
    private readonly repository: PrismaAdminVerificationsRepository,
    private readonly config: ConfigService,
  ) {}

  async listQueue(
    principal: AuthPrincipal,
    { page, pageSize }: AdminVerificationQueueQuery,
  ): Promise<AdminVerificationQueueResponse> {
    const rows = await this.repository.listQueue(requireAdminPrincipal(principal), page, pageSize);
    return {
      items: rows.slice(0, pageSize).map((row) => ({
        id: row.id,
        userId: row.userId,
        userName: row.userName,
        username: row.username,
        capabilities: row.capabilities,
        verificationType: row.verificationType,
        status: row.status,
        location:
          row.countryCode !== null && row.stateCode !== null && row.cityName !== null
            ? {
                countryCode: row.countryCode,
                stateCode: row.stateCode,
                cityName: row.cityName,
              }
            : null,
        submittedAt: row.submittedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      page,
      pageSize,
      hasMore: rows.length > pageSize,
    };
  }

  async startReview(principal: AuthPrincipal, id: string): Promise<AdminVerificationDecisionResponse> {
    const result = await this.repository.startReview(requireAdminPrincipal(principal), id);
    return { ...result, reviewedAt: result.reviewedAt?.toISOString() ?? null };
  }

  async reject(principal: AuthPrincipal, id: string, reason: string): Promise<AdminVerificationDecisionResponse> {
    const result = await this.repository.reject(requireAdminPrincipal(principal), id, reason);
    return { ...result, reviewedAt: result.reviewedAt?.toISOString() ?? null };
  }

  async approve(principal: AuthPrincipal, id: string): Promise<AdminVerificationDecisionResponse> {
    const admin = requireAdminPrincipal(principal);
    const environment = this.config.get<string>("NODE_ENV");
    if (
      this.config.get<string>("IDENTITY_APPROVAL_ENABLED") !== "true" ||
      this.config.get<string>("VERIFICATION_DOCUMENTS_ENABLED") !== "true" ||
      (environment !== "development" && environment !== "test")
    ) {
      throw new ServiceUnavailableException("Identity approval is unavailable");
    }
    const result = await this.repository.approve(admin, id);
    return { ...result, reviewedAt: result.reviewedAt?.toISOString() ?? null };
  }
}
