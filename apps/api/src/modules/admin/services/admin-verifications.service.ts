import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import type {
  AdminVerificationDecisionResponse,
  AdminVerificationQueueQuery,
  AdminVerificationQueueResponse,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/modules/admin/admin-authorization.js";
import { PrismaAdminVerificationsRepository } from "@/modules/admin/repositories/prisma-admin-verifications.repository.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";

@Injectable()
export class AdminVerificationsService {
  constructor(private readonly repository: PrismaAdminVerificationsRepository) {}

  async listQueue(
    principal: AuthPrincipal,
    { page, pageSize }: AdminVerificationQueueQuery,
  ): Promise<AdminVerificationQueueResponse> {
    const rows = await this.repository.listQueue(requireAdminPrincipal(principal), page, pageSize);
    return {
      items: rows.slice(0, pageSize).map((row) => ({
        id: row.id,
        userId: row.userId,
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

  async startReview(
    principal: AuthPrincipal,
    id: string,
  ): Promise<AdminVerificationDecisionResponse> {
    const result = await this.repository.startReview(requireAdminPrincipal(principal), id);
    return { ...result, reviewedAt: result.reviewedAt?.toISOString() ?? null };
  }

  async reject(
    principal: AuthPrincipal,
    id: string,
    reason: string,
  ): Promise<AdminVerificationDecisionResponse> {
    const result = await this.repository.reject(requireAdminPrincipal(principal), id, reason);
    return { ...result, reviewedAt: result.reviewedAt?.toISOString() ?? null };
  }

  approve(principal: AuthPrincipal): never {
    requireAdminPrincipal(principal);
    throw new ServiceUnavailableException(
      "Approval is unavailable until evidence review and phone verification are implemented",
    );
  }
}
