import { Module } from "@nestjs/common";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { HealthController } from "@/modules/health/health.controller.js";

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController],
})
export class HealthModule {}
