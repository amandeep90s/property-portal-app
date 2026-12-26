import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";

import type {
  CapabilitiesResponse,
  CapabilityInput,
  CreateProfileInput,
  ProfileResponse,
  PublicDealerDirectoryQuery,
  UpdateProfileInput,
} from "@repo/contracts";
import { ProfileAvatarService } from "@/profiles/profile-avatar.service.js";
import { PrismaProfilesRepository } from "@/profiles/repositories/prisma-profiles.repository.js";

@Injectable()
export class ProfilesService {
  constructor(
    private readonly profiles: PrismaProfilesRepository,
    private readonly avatars: ProfileAvatarService,
  ) {}

  async getByUsername(username: string) {
    const profile = await this.profiles.findByUsername(username.toLowerCase());

    if (!profile || profile.user.roles.some(({ role }) => role === "ADMIN")) {
      throw new NotFoundException("Profile not found");
    }

    const result = this.toPublicProfile(profile);
    const isPublicSeller =
      profile.user.status === "ACTIVE" &&
      profile.user.deletedAt === null &&
      !profile.user.roles.some(({ role }) => role === "ADMIN") &&
      profile.user.roles.some(({ role }) => role === "OWNER" || role === "DEALER");
    if (isPublicSeller) result.avatarUrl = await this.avatars.publicUrl(profile.userId, profile.profileImageKey);
    return result;
  }

  async getMine(userId: string) {
    const profile = await this.profiles.findByUserId(userId);

    if (!profile) {
      throw new NotFoundException("Profile has not been created");
    }

    return this.toPublicProfile(profile);
  }

  async listPublicDealers(query: PublicDealerDirectoryQuery) {
    const { rows, hasMore } = await this.profiles.listPublicDealers(query);
    const items = await Promise.all(
      rows.map(async ({ userId, profileImageKey, ...profile }) => ({
        ...profile,
        avatarUrl: await this.avatars.publicUrl(userId, profileImageKey),
      })),
    );
    return { items, page: query.page, pageSize: query.pageSize, hasMore };
  }

  async createOrReplace(userId: string, input: CreateProfileInput) {
    try {
      const profile = await this.profiles.createOrReplace(userId, this.normalizeProfile(input));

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
      const profile = await this.profiles.update(userId, this.normalizeProfile(input));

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

  async activateCapability(userId: string, input: CapabilityInput): Promise<CapabilitiesResponse> {
    const user = await this.profiles.findUserForCapability(userId);

    if (!user?.profile) {
      throw new BadRequestException("Create a profile before activating a capability");
    }

    if (user.roles.some(({ role }) => role === "ADMIN")) {
      throw new BadRequestException("Admin accounts cannot activate seller capabilities");
    }

    await this.profiles.activateCapability(userId, input.capability);
    const roles = await this.profiles.findRoles(userId);

    return { capabilities: roles.map(({ role }) => role) };
  }

  async removeCapability(userId: string, input: CapabilityInput): Promise<CapabilitiesResponse> {
    const user = await this.profiles.findUserForCapability(userId);

    if (!user?.profile) {
      throw new NotFoundException("Profile has not been created");
    }

    if (user.roles.some(({ role }) => role === "ADMIN")) {
      throw new BadRequestException("Admin accounts cannot remove seller capabilities");
    }

    await this.profiles.removeCapability(userId, input.capability);
    const roles = await this.profiles.findRoles(userId);

    return { capabilities: roles.map(({ role }) => role) };
  }

  private normalizeProfile<T extends CreateProfileInput | UpdateProfileInput>(input: T): T {
    return {
      ...input,
      ...(input.username ? { username: input.username.toLowerCase() } : {}),
    };
  }

  private toPublicProfile(
    profile: NonNullable<Awaited<ReturnType<PrismaProfilesRepository["findByUserId"]>>>,
  ): ProfileResponse {
    return {
      username: profile.username,
      avatarUrl: null,
      fullName: profile.fullName,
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
      fullyVerified:
        profile.user.status === "ACTIVE" &&
        profile.user.deletedAt === null &&
        profile.user.phoneVerificationStatus === "VERIFIED" &&
        profile.user.phoneVerifiedAt !== null &&
        profile.user.verifications.length > 0,
    };
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function isRecordNotFoundError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}
