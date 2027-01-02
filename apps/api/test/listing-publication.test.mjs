import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import {
  publicListingResponseSchema,
  sellerListingListQuerySchema,
  sellerListingListResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const { ListingPublicationService } = await import("@/listings/listing-publication.service.js");
const { ListingPublicationController } = await import("@/listings/listing-publication.controller.js");
const { PrismaListingPublicationRepository } =
  await import("@/listings/repositories/prisma-listing-publication.repository.js");
const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");

const listingId = "018f0000-0000-7000-8000-000000000001";
const candidateId = "018f0000-0000-7000-8000-000000000002";

test("removes private listing photos only after publication commits", async () => {
  const steps = [];
  const row = { id: listingId, status: "PUBLISHED", reviewedAt: new Date("2026-12-01T10:00:00.000Z") };
  const repository = {
    approve: jest.fn(async (_principal, _id, _lifetime, beforeCommit) => {
      steps.push("promotion-started");
      await beforeCommit(listingId);
      steps.push("publication-committed");
      return row;
    }),
  };
  const images = {
    promoteListingImages: jest.fn(async () => steps.push("public-copy-created")),
    removePrivateListingImages: jest.fn(async () => steps.push("private-copy-removed")),
  };
  const service = new ListingPublicationService(repository, { get: () => "90" }, images);

  await expect(
    service.approve(
      { userId: "018f0000-0000-7000-8000-000000000003", adminSessionId: "018f0000-0000-7000-8000-000000000004" },
      listingId,
    ),
  ).resolves.toMatchObject({ status: "PUBLISHED" });
  expect(steps).toEqual(["promotion-started", "public-copy-created", "publication-committed", "private-copy-removed"]);
});

test("validates seller listing pagination defaults", () => {
  expect(sellerListingListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  expect(sellerListingListQuerySchema.safeParse({ page: 0 }).success).toBe(false);
  expect(sellerListingListQuerySchema.safeParse({ unexpected: true }).success).toBe(false);
});

test("uses a stable publication tie-breaker for default listing discovery", async () => {
  const findMany = jest.fn().mockResolvedValue([]);
  const repository = new PrismaListingPublicationRepository({
    client: { listing: { findMany } },
  });

  await repository.listPublic({ page: 2, pageSize: 12, sort: "newest" });

  expect(findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: 12,
      take: 13,
    }),
  );
});

test("keeps price-on-request listings after priced results in both price sorts", async () => {
  for (const [sort, direction] of [
    ["price_asc", "asc"],
    ["price_desc", "desc"],
  ]) {
    const findMany = jest.fn().mockResolvedValue([]);
    const repository = new PrismaListingPublicationRepository({
      client: { listing: { findMany } },
    });

    await repository.listPublic({ page: 1, pageSize: 12, sort });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ price: { sort: direction, nulls: "last" } }, { id: "asc" }],
      }),
    );
  }
});

test("returns only public rental details for a published listing", async () => {
  const row = {
    id: listingId,
    slug: "pathankot-pg",
    title: "Paying guest accommodation",
    description: "Furnished accommodation near the city centre.",
    purpose: "PG",
    propertyType: { name: "Paying guest" },
    countryCode: "IN",
    countryName: "India",
    stateCode: "PB",
    stateName: "Punjab",
    cityName: "Pathankot",
    locality: { name: "Model Town" },
    price: 15000n,
    priceType: "PER_BED_MONTH",
    negotiable: false,
    areaValue: "50",
    areaUnit: "SQM",
    areaBasis: "CARPET",
    bedrooms: 1,
    bathrooms: 1,
    furnishing: "FURNISHED",
    publishedAt: new Date("2026-12-01T10:00:00.000Z"),
    details: {
      availabilityDate: new Date("2026-12-15T00:00:00.000Z"),
      depositAmountInr: 10000n,
      maintenanceAmountInr: 500n,
      maintenanceIncluded: false,
      brokerageAmountInr: 1000n,
      brokerageDisclosure: "AMOUNT",
      pgPriceBasis: "PER_BED",
      pgSharingCapacity: 2,
      pgMeals: "OPTIONAL",
      tenantPreferences: { private: "data" },
    },
    seller: { profile: { username: "local-seller", fullName: "Local Seller" } },
  };
  const repository = { findPublic: jest.fn().mockResolvedValue(row) };
  const service = new ListingPublicationService(repository, { get: jest.fn() }, {});

  const response = await service.findPublic(row.slug);

  expect(publicListingResponseSchema.safeParse(response).success).toBe(true);
  expect(response.details).toEqual({
    availabilityDate: "2026-12-15",
    depositAmountInr: "10000",
    maintenanceAmountInr: "500",
    maintenanceIncluded: false,
    brokerageAmountInr: "1000",
    brokerageDisclosure: "AMOUNT",
    pgPriceBasis: "PER_BED",
    pgSharingCapacity: 2,
    pgMeals: "OPTIONAL",
  });
  expect(response.details).not.toHaveProperty("tenantPreferences");
  expect(response.seller).toEqual({ username: "local-seller", fullName: "Local Seller" });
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
  const service = new ListingPublicationService(repository, { get: jest.fn() }, {});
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
    expect(publication.listSellerListings).toHaveBeenCalledWith("018f0000-0000-7000-8000-000000000003", {
      page: 1,
      pageSize: 20,
    });
  });
});
