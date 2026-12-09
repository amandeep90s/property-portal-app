import { jest } from "@jest/globals";
import cookieParser from "cookie-parser";
import request from "supertest";
import { Test } from "@nestjs/testing";
import {
  sellerListingListQuerySchema,
  sellerListingListResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const { ListingPublicationService } = await import("@/listings/listing-publication.service.js");
const { ListingPublicationController } = await import("@/listings/listing-publication.controller.js");
const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");

const listingId = "018f0000-0000-7000-8000-000000000001";
const candidateId = "018f0000-0000-7000-8000-000000000002";

test("validates seller listing pagination defaults", () => {
  expect(sellerListingListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  expect(sellerListingListQuerySchema.safeParse({ page: 0 }).success).toBe(false);
  expect(sellerListingListQuerySchema.safeParse({ unexpected: true }).success).toBe(false);
});

test("serializes seller lifecycle summaries and paginates without private fields", async () => {
  const row = {
    id: listingId,
    slug: "pathankot-home",
    title: "Pathankot home",
    purpose: "SALE",
    status: "REJECTED",
    cityName: "Pathankot",
    locality: "Model Town",
    price: 2500000n,
    priceType: "TOTAL",
    publishedAt: null,
    expiresAt: null,
    lastConfirmedAvailableAt: null,
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    moderationReason: "Confirmed duplicate listing",
    duplicateCandidateId: candidateId,
    duplicateAppealStatus: "PENDING",
    address: "Private address",
  };
  const repository = { listSellerListings: jest.fn().mockResolvedValue([row, { ...row, id: candidateId }]) };
  const service = new ListingPublicationService(repository, { get: jest.fn() });
  const response = await service.listSellerListings("018f0000-0000-7000-8000-000000000003", {
    page: 1,
    pageSize: 1,
  });

  expect(sellerListingListResponseSchema.safeParse(response).success).toBe(true);
  expect(response).toMatchObject({
    page: 1,
    pageSize: 1,
    hasMore: true,
    items: [
      {
        id: listingId,
        status: "REJECTED",
        price: "2500000",
        moderationReason: "Confirmed duplicate listing",
        duplicateCandidateId: candidateId,
        duplicateAppealStatus: "PENDING",
      },
    ],
  });
  expect(response.items[0]).not.toHaveProperty("address");
  expect(response.items).toHaveLength(1);
});

describe("seller listing lifecycle HTTP boundary", () => {
  let app;
  let publication;

  beforeEach(async () => {
    publication = {
      listSellerListings: jest.fn().mockResolvedValue({
        items: [],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ListingPublicationController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: {
            verifyAccessToken: jest.fn().mockResolvedValue({ userId: "018f0000-0000-7000-8000-000000000003" }),
          },
        },
        { provide: ListingPublicationService, useValue: publication },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and returns a no-store seller list", async () => {
    await request(app.getHttpServer()).get("/listings/seller/mine").expect(401);
    await request(app.getHttpServer())
      .get("/listings/seller/mine")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(publication.listSellerListings).toHaveBeenCalledWith(
      "018f0000-0000-7000-8000-000000000003",
      { page: 1, pageSize: 20 },
    );
  });
});
