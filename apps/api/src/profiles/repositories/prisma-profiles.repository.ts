import { Injectable } from "@nestjs/common";

import type {
  CapabilityInput,
  CreateProfileInput,
  PublicDealerDirectoryQuery,
  UpdateProfileInput,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const publicProfileSelect = {
  userId: true,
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
      status: true,
      deletedAt: true,
      phoneVerificationStatus: true,
      phoneVerifiedAt: true,
      verifications: {
        where: {
          verificationType: "IDENTITY",
          status: "VERIFIED",
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] as Prisma.UserVerificationWhereInput[],
        },
        select: { id: true },
        take: 1,
      },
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

  async listPublicDealers(query: PublicDealerDirectoryQuery) {
    const rows = await this.prisma.client.userProfile.findMany({
      where: {
        user: {
          is: {
            status: "ACTIVE",
            deletedAt: null,
            roles: { some: { role: "DEALER" }, none: { role: "ADMIN" } },
          },
        },
      },
      orderBy: [{ fullName: "asc" }, { username: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
      select: {
        userId: true,
        profileImageKey: true,
        username: true,
        fullName: true,
        bio: true,
        cityName: true,
        stateName: true,
        businessName: true,
        businessType: true,
        user: {
          select: {
            status: true,
            deletedAt: true,
            phoneVerificationStatus: true,
            phoneVerifiedAt: true,
            verifications: {
              where: {
                verificationType: "IDENTITY",
                status: "VERIFIED",
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
              },
              select: { id: true },
              take: 1,
            },
          },
        },
      },
    });
    return {
      rows: rows.slice(0, query.pageSize).map(({ user, ...profile }) => ({
        ...profile,
        fullyVerified:
          user.status === "ACTIVE" &&
          user.deletedAt === null &&
          user.phoneVerificationStatus === "VERIFIED" &&
          user.phoneVerifiedAt !== null &&
          user.verifications.length > 0,
      })),
      hasMore: rows.length > query.pageSize,
    };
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

  async activateCapability(userId: string, capability: CapabilityInput["capability"]): Promise<void> {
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

  async removeCapability(userId: string, capability: CapabilityInput["capability"]): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      const currentRoles = await transaction.userRole.findMany({
        where: { userId },
        select: { role: true },
      });

      if (!currentRoles.some(({ role }) => role === capability)) return;

      const hasOtherSellerCapability = currentRoles.some(
        ({ role }) => (role === "OWNER" || role === "DEALER") && role !== capability,
      );

      if ((capability === "OWNER" || capability === "DEALER") && !hasOtherSellerCapability) {
        const managedListing = await transaction.listing.findFirst({
          where: {
            sellerUserId: userId,
            deletedAt: null,
            status: { in: ["PENDING_REVIEW", "UNDER_REVIEW", "PUBLISHED", "PAUSED"] },
          },
          select: { id: true },
        });

        if (managedListing) {
          throw new ApplicationError(
            "CONFLICT",
            "Close or archive your active listings before removing your last seller capability",
          );
        }
      }

      if (capability === "SERVICE_PROVIDER") {
        const managedService = await transaction.service.findFirst({
          where: {
            providerUserId: userId,
            deletedAt: null,
            status: { in: ["PENDING_REVIEW", "PUBLISHED"] },
          },
          select: { id: true },
        });

        if (managedService) {
          throw new ApplicationError(
            "CONFLICT",
            "Archive your active services before removing the service-provider capability",
          );
        }
      }

      const removed = await transaction.userRole.deleteMany({
        where: { userId, role: capability },
      });

      if (removed.count === 1) {
        await transaction.auditLog.create({
          data: {
            actorUserId: userId,
            action: "USER_CAPABILITY_REMOVED",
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
