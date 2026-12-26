import { Module } from "@nestjs/common";

import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import {
  PublicListingReviewsController,
  PublicReviewsController,
  PublicServiceReviewsController,
  ReviewsController,
} from "@/reviews/reviews.controller.js";
import { PrismaReviewsRepository } from "@/reviews/reviews.repository.js";
import { ReviewsService } from "@/reviews/reviews.service.js";
import { ServicesModule } from "@/services/services.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, ServicesModule],
  controllers: [
    ReviewsController,
    PublicReviewsController,
    PublicListingReviewsController,
    PublicServiceReviewsController,
  ],
  providers: [ReviewsService, PrismaReviewsRepository],
})
export class ReviewsModule {}
