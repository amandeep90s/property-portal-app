import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
import { S3ObjectStorageModule } from "@/infrastructure/storage/s3-object-storage.module.js";
import { ListingsModule } from "@/listings/listings.module.js";
import { ProfileAvatarController, PublicProfileAvatarController } from "@/profiles/profile-avatar.controller.js";
import { ProfileAvatarService } from "@/profiles/profile-avatar.service.js";
import { ProfilesController } from "@/profiles/profiles.controller.js";
import { ProfilesService } from "@/profiles/profiles.service.js";
import { PrismaProfilesRepository } from "@/profiles/repositories/prisma-profiles.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule, ListingsModule, S3ObjectStorageModule, RateLimitModule],
  controllers: [ProfileAvatarController, PublicProfileAvatarController, ProfilesController],
  providers: [ProfilesService, PrismaProfilesRepository, ProfileAvatarService],
})
export class ProfilesModule {}
