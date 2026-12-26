import { randomUUID } from "node:crypto";

import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import sharp from "sharp";

import { MAX_AVATAR_BYTES } from "@repo/contracts";
import type { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import {
  S3ObjectStorageService,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";

export { MAX_AVATAR_BYTES };
type AvatarFile = { buffer: Buffer; size: number; mimetype: string };

export async function normalizeAvatar(file: AvatarFile | undefined): Promise<Buffer> {
  if (
    !file ||
    !Buffer.isBuffer(file.buffer) ||
    file.size !== file.buffer.length ||
    file.size < 1 ||
    file.size > MAX_AVATAR_BYTES
  ) {
    throw new BadRequestException("An image of at most 1 MB is required");
  }
  const formats = new Map([
    ["image/jpeg", "jpeg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
  ]);
  const expected = formats.get(file.mimetype);
  if (!expected) throw new BadRequestException("Only JPEG, PNG and WebP images are accepted");
  try {
    const image = sharp(file.buffer, { limitInputPixels: 40_000_000, failOn: "error" });
    const metadata = await image.metadata();
    if (metadata.format !== expected || (metadata.pages ?? 1) !== 1) {
      throw new BadRequestException("The image format is invalid or animated");
    }
    return await image
      .rotate()
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "white" })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch (error: unknown) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException("The image could not be decoded");
  }
}

@Injectable()
export class ProfileAvatarService {
  private readonly logger = new Logger(ProfileAvatarService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: S3ObjectStorageService,
    private readonly config: ConfigService,
  ) {}

  private location() {
    return validateS3StorageLocation({
      bucket: this.config.get<string>("OBJECT_STORAGE_BUCKET") ?? "",
      region: this.config.get<string>("OBJECT_STORAGE_REGION") ?? "",
      endpoint: this.config.get<string>("OBJECT_STORAGE_ENDPOINT") ?? "",
      accessKeyId: this.config.get<string>("OBJECT_STORAGE_ACCESS_KEY_ID") ?? "",
      secretAccessKey: this.config.get<string>("OBJECT_STORAGE_SECRET_ACCESS_KEY") ?? "",
    });
  }

  private validateKey(key: string, userId: string) {
    const prefix = `profile-avatars/${userId}/`;
    if (!key.startsWith(prefix) || !/^[0-9a-f-]{36}\.jpg$/.test(key.slice(prefix.length))) {
      throw new ServiceUnavailableException("Avatar storage reference is invalid");
    }
  }

  private async withProfile<T>(
    userId: string,
    operation: (tx: Prisma.TransactionClient, key: string | null) => Promise<T>,
  ): Promise<T> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const users = await tx.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
        SELECT "status", "email_verified_at" AS "emailVerifiedAt" FROM "users"
        WHERE "id" = ${userId}::uuid AND "deleted_at" IS NULL FOR UPDATE
      `;
        if (!users[0] || users[0].status !== "ACTIVE" || !users[0].emailVerifiedAt) {
          throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
        }
        const roles = await tx.$queryRaw<{ role: string }[]>`
        SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
      `;
        if (
          roles.some(({ role }) => role === "ADMIN") ||
          !roles.some(({ role }) => role === "OWNER" || role === "DEALER")
        ) {
          throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
        }
        const profiles = await tx.$queryRaw<{ key: string | null }[]>`
        SELECT "profile_image_key" AS "key" FROM "user_profiles"
        WHERE "user_id" = ${userId}::uuid FOR UPDATE
      `;
        if (!profiles[0]) throw new ApplicationError("NOT_FOUND", "Profile has not been created");
        return operation(tx, profiles[0].key);
      },
      { timeout: 30_000 },
    );
  }

  async get(userId: string) {
    const key = await this.withProfile(userId, async (_tx, current) => current);
    if (!key) return { url: null };
    this.validateKey(key, userId);
    return { url: await this.storage.signedReadUrl(this.location(), key, "image/jpeg", "inline") };
  }

  async getPublic(username: string) {
    const profile = await this.prisma.client.userProfile.findFirst({
      where: {
        username: username.toLowerCase(),
        user: {
          status: "ACTIVE",
          deletedAt: null,
          roles: { some: { role: { in: ["OWNER", "DEALER"] } }, none: { role: "ADMIN" } },
        },
      },
      select: { userId: true, profileImageKey: true },
    });
    if (!profile) return { url: null };
    return { url: await this.publicUrl(profile.userId, profile.profileImageKey) };
  }

  async publicUrl(userId: string, key: string | null): Promise<string | null> {
    if (!key) return null;
    try {
      this.validateKey(key, userId);
      return await this.storage.signedReadUrl(this.location(), key, "image/jpeg", "inline");
    } catch {
      this.logger.warn("Public avatar URL could not be generated");
      return null;
    }
  }

  async upload(userId: string, file: AvatarFile | undefined) {
    const bytes = await normalizeAvatar(file);
    const location = this.location();
    const key = `profile-avatars/${userId}/${randomUUID()}.jpg`;
    let attempted = false;
    let callbackCompleted = false;
    const previous: { key: string | null } = { key: null };
    try {
      await this.withProfile(userId, async (tx, current) => {
        previous.key = current;
        if (current) this.validateKey(current, userId);
        attempted = true;
        await this.storage.put(location, key, bytes, "image/jpeg", "inline");
        await tx.userProfile.update({ where: { userId }, data: { profileImageKey: key } });
        await tx.auditLog.create({
          data: {
            actorUserId: userId,
            action: "PROFILE_AVATAR_UPLOADED",
            entityType: "USER",
            entityId: userId,
          },
        });
        callbackCompleted = true;
      });
    } catch (error: unknown) {
      if (attempted && !callbackCompleted) {
        try {
          await this.storage.remove(location, key);
        } catch {
          this.logger.error(`Avatar upload cleanup requires reconciliation for ${key}`);
        }
      } else if (callbackCompleted) {
        this.logger.error(`Avatar upload commit requires reconciliation for ${key}`);
      }
      throw error;
    }
    if (previous.key) {
      try {
        await this.storage.remove(location, previous.key);
      } catch {
        this.logger.error(`Previous avatar deletion requires reconciliation for ${previous.key}`);
      }
    }
    return { url: await this.storage.signedReadUrl(location, key, "image/jpeg", "inline") };
  }

  async remove(userId: string) {
    const location = this.location();
    await this.withProfile(userId, async (tx, key) => {
      if (!key) return;
      this.validateKey(key, userId);
      // Keep the reference on storage failure so the user can retry deletion.
      await this.storage.remove(location, key);
      await tx.userProfile.update({ where: { userId }, data: { profileImageKey: null } });
      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          action: "PROFILE_AVATAR_DELETED",
          entityType: "USER",
          entityId: userId,
        },
      });
    });
    return { url: null };
  }
}
