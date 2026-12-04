import { Injectable } from "@nestjs/common";
import type { CapabilityInput, CreateProfileInput, UpdateProfileInput } from "@repo/contracts";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const publicProfileSelect = {
  username: true,
  fullName: true,
  profileImageKey: true,
  bio: true,
  countryCode: true,
  countryName: true,
  stateCode: true,
  stateName: true,
  cityName: true,
  businessName: true,
  businessType: true,
  preferredLanguage: true,
  user: {
    select: {
      roles: { select: { role: true } },
    },
  },
} as const;

@Injectable()
export class PrismaProfilesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUsername(username: string) {
    return this.prisma.client.userProfile.findUnique({
      where: { username },
      select: publicProfileSelect,
    });
  }

  async findByUserId(userId: string) {
    return this.prisma.client.userProfile.findUnique({
      where: { userId },
      select: publicProfileSelect,
    });
  }

  async createOrReplace(userId: string, input: CreateProfileInput) {
    return this.prisma.client.userProfile.upsert({
      where: { userId },
      create: { userId, ...input },
      update: input,
      select: publicProfileSelect,
    });
  }

  async update(userId: string, input: UpdateProfileInput) {
    return this.prisma.client.userProfile.update({
      where: { userId },
      data: input,
      select: publicProfileSelect,
    });
  }

  async findUserForCapability(userId: string) {
    return this.prisma.client.user.findUnique({
      where: { id: userId },
      select: {
        roles: { select: { role: true } },
        profile: { select: { userId: true } },
      },
    });
  }

  async activateCapability(
    userId: string,
    capability: CapabilityInput["capability"],
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      const inserted = await transaction.userRole.createMany({
        data: [{ userId, role: capability }],
        skipDuplicates: true,
      });

      if (inserted.count === 1) {
        await transaction.auditLog.create({
          data: {
            actorUserId: userId,
            action: "USER_CAPABILITY_ACTIVATED",
            entityType: "USER",
            entityId: userId,
            metadata: { capability },
          },
        });
      }
    });
  }

  async findRoles(userId: string) {
    return this.prisma.client.userRole.findMany({
      where: { userId },
      select: { role: true },
      orderBy: { role: "asc" },
    });
  }
}
