import { Injectable } from "@nestjs/common";
import type { VerificationListQuery, VerificationListResponse } from "@repo/contracts";
import { PrismaVerificationsRepository } from "@/modules/verifications/repositories/prisma-verifications.repository.js";

@Injectable()
export class VerificationsService {
  constructor(private readonly verifications: PrismaVerificationsRepository) {}

  async listMine(
    userId: string,
    { page, pageSize }: VerificationListQuery,
  ): Promise<VerificationListResponse> {
    const records = await this.verifications.findForUser(userId, page, pageSize);

    return {
      items: records.slice(0, pageSize).map((record) => ({
        id: record.id,
        verificationType: record.verificationType,
        status: record.status,
        submittedAt: record.submittedAt?.toISOString() ?? null,
        reviewedAt: record.reviewedAt?.toISOString() ?? null,
        expiresAt: record.expiresAt?.toISOString() ?? null,
        rejectionReason: record.rejectionReason,
        businessType: record.businessType,
        registryName: record.registryName,
        registryReference: record.registryReference,
        registryResult: record.registryResult,
        createdAt: record.createdAt.toISOString(),
      })),
      page,
      pageSize,
      hasMore: records.length > pageSize,
    };
  }
}
