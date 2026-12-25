import { Module } from "@nestjs/common";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ProfilesController } from "@/profiles/profiles.controller.js";
import { ProfilesService } from "@/profiles/profiles.service.js";
import { PrismaProfilesRepository } from "@/profiles/repositories/prisma-profiles.repository.js";
import { ListingsModule } from "@/listings/listings.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, ListingsModule],
  controllers: [ProfilesController],
  providers: [ProfilesService, PrismaProfilesRepository],
})
export class ProfilesModule {}
