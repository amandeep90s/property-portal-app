import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../infrastructure/database/prisma.service.js";
import type { CapabilityInput, CreateProfileInput, UpdateProfileInput } from "./profile.schemas.js";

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
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async getByUsername(username: string) {
    const profile = await this.prisma.client.userProfile.findUnique({
      where: { username: username.toLowerCase() },
      select: publicProfileSelect,
    });

    if (!profile) {
      throw new NotFoundException("Profile not found");
    }

    return this.toPublicProfile(profile);
  }

  async getMine(userId: string) {
    const profile = await this.prisma.client.userProfile.findUnique({
      where: { userId },
      select: publicProfileSelect,
    });

    if (!profile) {
      throw new NotFoundException("Profile has not been created");
    }

    return this.toPublicProfile(profile);
  }

  async createOrReplace(userId: string, input: CreateProfileInput) {
    try {
      const profile = await this.prisma.client.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          ...this.normalizeProfile(input),
        },
        update: this.normalizeProfile(input),
        select: publicProfileSelect,
      });

      return this.toPublicProfile(profile);
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException("That username is already in use");
      }
      throw error;
    }
  }

  async updateMine(userId: string, input: UpdateProfileInput) {
    try {
      const profile = await this.prisma.client.userProfile.update({
        where: { userId },
        data: this.normalizeProfile(input),
        select: publicProfileSelect,
      });

      return this.toPublicProfile(profile);
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        throw new ConflictException("That username is already in use");
      }
      if (isRecordNotFoundError(error)) {
        throw new NotFoundException("Profile has not been created");
      }
      throw error;
    }
  }

  async activateCapability(userId: string, input: CapabilityInput) {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: {
        roles: { select: { role: true } },
        profile: { select: { userId: true } },
      },
    });

    if (!user?.profile) {
      throw new BadRequestException("Create a profile before activating a capability");
    }

    if (user.roles.some(({ role }) => role === "ADMIN")) {
      throw new BadRequestException("Admin accounts cannot activate seller capabilities");
    }

    await this.prisma.client.$transaction(async (transaction) => {
      const inserted = await transaction.userRole.createMany({
        data: [{ userId, role: input.capability }],
        skipDuplicates: true,
      });

      if (inserted.count === 1) {
        await transaction.auditLog.create({
          data: {
            actorUserId: userId,
            action: "USER_CAPABILITY_ACTIVATED",
            entityType: "USER",
            entityId: userId,
            metadata: { capability: input.capability },
          },
        });
      }
    });

    const roles = await this.prisma.client.userRole.findMany({
      where: { userId },
      select: { role: true },
      orderBy: { role: "asc" },
    });

    return { capabilities: roles.map(({ role }) => role) };
  }

  private normalizeProfile<T extends CreateProfileInput | UpdateProfileInput>(input: T): T {
    return {
      ...input,
      ...(input.username ? { username: input.username.toLowerCase() } : {}),
    };
  }

  private toPublicProfile(profile: {
    username: string;
    fullName: string;
    profileImageKey: string | null;
    bio: string | null;
    countryCode: string;
    countryName: string;
    stateCode: string;
    stateName: string;
    cityName: string;
    businessName: string | null;
    businessType: string | null;
    preferredLanguage: string;
    user: { roles: Array<{ role: string }> };
  }) {
    return {
      username: profile.username,
      fullName: profile.fullName,
      profileImageKey: profile.profileImageKey,
      bio: profile.bio,
      location: {
        countryCode: profile.countryCode,
        countryName: profile.countryName,
        stateCode: profile.stateCode,
        stateName: profile.stateName,
        cityName: profile.cityName,
      },
      businessName: profile.businessName,
      businessType: profile.businessType,
      preferredLanguage: profile.preferredLanguage,
      capabilities: profile.user.roles.map(({ role }) => role).filter((role) => role !== "ADMIN"),
    };
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function isRecordNotFoundError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}
