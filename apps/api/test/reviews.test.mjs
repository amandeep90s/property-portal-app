import "reflect-metadata";
import { jest } from "@jest/globals";
import { NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import {
  publicListingReviewListResponseSchema,
  publicServiceReviewListResponseSchema,
  publicReviewListResponseSchema,
  reviewCreateResponseSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaReviewsRepository } from "@/reviews/reviews.repository.js";
import {
  PublicListingReviewsController,
  PublicReviewsController,
  PublicServiceReviewsController,
  ReviewsController,
} from "@/reviews/reviews.controller.js";
import { ReviewsService } from "@/reviews/reviews.service.js";
import { ServicesService } from "@/services/services.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");

const principal = { userId: "018f0000-0000-7000-8000-000000000001" };
const reviewId = "018f0000-0000-7000-8000-000000000002";
const targetId = "018f0000-0000-7000-8000-000000000003";

describe("reviews API", () => {
  let app;
  let auth;
  let reviews;
  let services;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    reviews = {
      create: jest.fn().mockResolvedValue({
        id: reviewId,
        contextType: "LISTING",
        contextId: targetId,
        status: "PENDING",
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
      listApprovedForUsername: jest.fn().mockResolvedValue({
        items: [],
        page: 1,
        pageSize: 20,
        hasMore: false,
        totalApproved: 0,
        averageRating: null,
      }),
      listApprovedForListing: jest.fn().mockResolvedValue({
        items: [{
          id: reviewId,
          reviewer: { username: "reviewer", fullName: "Reviewer" },
          rating: 5,
          review: "Excellent",
          createdAt: "2026-01-01T00:00:00.000Z",
        }],
        page: 1,
        pageSize: 5,
        hasMore: false,
        totalApproved: 1,
        averageRating: 5,
      }),
      listApprovedForService: jest.fn().mockResolvedValue({
        items: [{
          id: reviewId,
          reviewer: { username: "reviewer", fullName: "Reviewer" },
          rating: 4,
          review: "Great service",
          createdAt: "2026-01-01T00:00:00.000Z",
        }],
        page: 1,
        pageSize: 5,
        hasMore: false,
        totalApproved: 1,
        averageRating: 4,
      }),
    };
    services = { getPublic: jest.fn().mockResolvedValue({ id: targetId }) };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }])],
      controllers: [
        ReviewsController,
        PublicReviewsController,
        PublicListingReviewsController,
        PublicServiceReviewsController,
      ],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        { provide: AuthService, useValue: auth },
        { provide: ReviewsService, useValue: reviews },
        { provide: ServicesService, useValue: services },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires auth and validates review submissions", async () => {
    await request(app.getHttpServer())
      .post("/reviews")
      .send({ contextType: "LISTING", contextId: targetId, rating: 5 })
      .expect(401);
    await request(app.getHttpServer())
      .post("/reviews")
      .set("Cookie", "property_access=valid-access")
      .send({ contextType: "LISTING", contextId: targetId, rating: 6 })
      .expect(400);
    expect(reviews.create).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .post("/reviews")
      .set("Cookie", "property_access=valid-access")
      .set("X-User-Id", "another-user")
      .send({ contextType: "LISTING", contextId: targetId, rating: 5, review: "  Excellent  " })
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(reviewCreateResponseSchema.safeParse(response.body).success).toBe(true);
    expect(auth.verifyAccessToken).toHaveBeenCalledWith("valid-access");
    expect(reviews.create).toHaveBeenCalledWith(principal.userId, {
      contextType: "LISTING",
      contextId: targetId,
      rating: 5,
      review: "Excellent",
    });
  });

  test("maps the one-review-per-target constraint to a conflict", async () => {
    const duplicateError = Object.assign(new Error("unique review target"), { code: "P2002" });
    const repository = new PrismaReviewsRepository({
      client: {
        $transaction: async () => {
          throw duplicateError;
        },
      },
    });
    await expect(repository.create(principal.userId, {
      contextType: "USER",
      targetUsername: "target-user",
      rating: 5,
    })).rejects.toMatchObject({ code: "CONFLICT" });
  });

  test("validates public profile review queries and response shape", async () => {
    await request(app.getHttpServer())
      .get("/profiles/customer/reviews?page=0")
      .expect(400);
    await request(app.getHttpServer())
      .get("/profiles/bad%20name/reviews")
      .expect(400);

    const response = await request(app.getHttpServer())
      .get("/profiles/Customer/reviews?pageSize=10")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(publicReviewListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(reviews.listApprovedForUsername).toHaveBeenCalledWith("Customer", {
      page: 1,
      pageSize: 10,
    });
  });

  test("validates public listing review queries and returns only the public response shape", async () => {
    await request(app.getHttpServer())
      .get("/listings/not-a-uuid/reviews")
      .expect(400);
    await request(app.getHttpServer())
      .get(`/listings/${targetId}/reviews?pageSize=0`)
      .expect(400);

    const response = await request(app.getHttpServer())
      .get(`/listings/${targetId}/reviews?pageSize=5`)
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(publicListingReviewListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(reviews.listApprovedForListing).toHaveBeenCalledWith(targetId, {
      page: 1,
      pageSize: 5,
    });
  });

  test("validates public service review queries and returns the service-scoped summary", async () => {
    await request(app.getHttpServer())
      .get("/services/not-a-uuid/reviews")
      .expect(400);
    await request(app.getHttpServer())
      .get(`/services/${targetId}/reviews?pageSize=0`)
      .expect(400);

    services.getPublic.mockRejectedValueOnce(new NotFoundException());
    await request(app.getHttpServer())
      .get(`/services/${targetId}/reviews`)
      .expect(404);
    expect(reviews.listApprovedForService).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get(`/services/${targetId}/reviews?pageSize=5`)
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(publicServiceReviewListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(services.getPublic).toHaveBeenCalledWith(targetId);
    expect(reviews.listApprovedForService).toHaveBeenCalledWith(targetId, {
      page: 1,
      pageSize: 5,
    });
  });
});
