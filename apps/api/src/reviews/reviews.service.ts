import { Injectable } from "@nestjs/common";
import type {
  CreateReviewInput,
  PublicReviewListResponse,
  PublicReviewQuery,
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
}
