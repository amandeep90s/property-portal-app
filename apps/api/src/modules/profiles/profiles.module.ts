import { Module } from "@nestjs/common";
import { AuthModule } from "@/modules/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ProfilesController } from "@/modules/profiles/profiles.controller.js";
import { ProfilesService } from "@/modules/profiles/services/profiles.service.js";
import { PrismaProfilesRepository } from "@/modules/profiles/repositories/prisma-profiles.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule],
  controllers: [ProfilesController],
  providers: [ProfilesService, PrismaProfilesRepository],
})
export class ProfilesModule {}
