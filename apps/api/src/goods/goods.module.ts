import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { AdminGoodsController } from "@/goods/admin-goods.controller.js";
import { AdminGoodsDuplicatesController } from "@/goods/admin-goods-duplicates.controller.js";
import { GoodsController } from "@/goods/goods.controller.js";
import { GoodsDiscoveryRepository } from "@/goods/goods-discovery.repository.js";
import { GoodsDraftsController } from "@/goods/goods-drafts.controller.js";
import { GoodsDraftsRepository } from "@/goods/goods-drafts.repository.js";
import { GoodsDuplicatesRepository } from "@/goods/goods-duplicates.repository.js";
import { GoodsEnquiriesController } from "@/goods/goods-enquiries.controller.js";
import { GoodsEnquiriesRepository } from "@/goods/goods-enquiries.repository.js";
import { GoodsImagesController } from "@/goods/goods-images.controller.js";
import { GoodsImagesService } from "@/goods/goods-images.service.js";
import { GoodsLifecycleRepository } from "@/goods/goods-lifecycle.repository.js";
import { SellerGoodsLifecycleController } from "@/goods/seller-goods-lifecycle.controller.js";
import { SellerGoodsReviewsController } from "@/goods/seller-goods-reviews.controller.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
import { S3ObjectStorageModule } from "@/infrastructure/storage/s3-object-storage.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, RateLimitModule, S3ObjectStorageModule],
  controllers: [
    GoodsDraftsController,
    GoodsController,
    AdminGoodsController,
    SellerGoodsReviewsController,
    SellerGoodsLifecycleController,
    AdminGoodsDuplicatesController,
    GoodsEnquiriesController,
    GoodsImagesController,
  ],
  providers: [
    GoodsDraftsRepository,
    GoodsDiscoveryRepository,
    GoodsLifecycleRepository,
    GoodsDuplicatesRepository,
    GoodsEnquiriesRepository,
    GoodsImagesService,
  ],
})
export class GoodsModule {}
