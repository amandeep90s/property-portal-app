import { Module } from "@nestjs/common";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
import { GoodsController } from "@/goods/goods.controller.js";
import { GoodsDraftsController } from "@/goods/goods-drafts.controller.js";
import { GoodsDraftsRepository } from "@/goods/goods-drafts.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule, RateLimitModule],
  controllers: [GoodsController, GoodsDraftsController],
  providers: [GoodsDraftsRepository],
})
export class GoodsModule {}
