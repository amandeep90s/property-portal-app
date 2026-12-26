import { Injectable } from "@nestjs/common";

import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Injectable()
export class PrismaVerificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findForUser(userId: string, page: number, pageSize: number) {
    return this.prisma.client.userVerification.findMany({
      where: { userId },
      select: {
        id: true,
        verificationType: true,
        status: true,
        submittedAt: true,
        reviewedAt: true,
        expiresAt: true,
        rejectionReason: true,
        businessType: true,
        registryName: true,
        registryReference: true,
        registryResult: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    });
  }
}
