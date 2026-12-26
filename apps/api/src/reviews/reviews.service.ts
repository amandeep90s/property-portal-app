import { Injectable } from "@nestjs/common";

import type {
  CreateReviewInput,
  PublicListingReviewListResponse,
  PublicReviewListResponse,
  PublicReviewQuery,
  PublicServiceReviewListResponse,
  ReviewCreateResponse,
} from "@repo/contracts";
import { PrismaReviewsRepository } from "@/reviews/reviews.repository.js";

@Injectable()
export class ReviewsService {
  constructor(private readonly reviews: PrismaReviewsRepository) {}

  create(reviewerUserId: string, input: CreateReviewInput): Promise<ReviewCreateResponse> {
    return this.reviews.create(reviewerUserId, input);
  }

  listApprovedForUsername(username: string, query: PublicReviewQuery): Promise<PublicReviewListResponse> {
    return this.reviews.listApprovedForUsername(username, query);
  }

  listApprovedForListing(listingId: string, query: PublicReviewQuery): Promise<PublicListingReviewListResponse> {
    return this.reviews.listApprovedForListing(listingId, query);
  }

  listApprovedForService(serviceId: string, query: PublicReviewQuery): Promise<PublicServiceReviewListResponse> {
    return this.reviews.listApprovedForService(serviceId, query);
  }
}
