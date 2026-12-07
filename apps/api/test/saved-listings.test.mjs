import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";
import {
  savedListingInputSchema,
  savedListingListResponseSchema,
  savedListingResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { SavedListingsController } from "@/listings/saved-listings.controller.js";
import { SavedListingsService } from "@/listings/saved-listings.service.js";
import { PrismaSavedListingsRepository } from "@/listings/repositories/prisma-saved-listings.repository.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const listing = {
  id: listingId,
  slug: "public-listing",
  title: "Public listing",
  purpose: "SALE",
  propertyType: "House",
  countryCode: "IN",
  countryName: "India",
  stateCode: "PB",
  stateName: "Punjab",
  cityName: "Pathankot",
  locality: null,
  price: "1000000",
  priceType: "TOTAL",
  negotiable: false,
  areaValue: "100",
  areaUnit: "SQYD",
  areaBasis: "PLOT",
  bedrooms: null,
  bathrooms: null,
  publishedAt: "2026-12-01T00:00:00.000Z",
};
const savedResponse = {
  savedAt: "2026-12-02T00:00:00.000Z",
  listing,
};

test("validates a saved listing id and response without private listing fields", () => {
  expect(savedListingInputSchema.safeParse({ listingId }).success).toBe(true);
  expect(savedListingInputSchema.safeParse({ listingId, status: "DRAFT" }).success).toBe(false);
  expect(savedListingInputSchema.safeParse({ listingId: "not-a-uuid" }).success).toBe(false);
  expect(savedListingResponseSchema.safeParse(savedResponse).success).toBe(true);
  expect(
    savedListingResponseSchema.safeParse({
      ...savedResponse,
      listing: { ...listing, address: "private address" },
    }).success,
  ).toBe(false);
});

test("serializes saved listing timestamps and paginates without leaking database fields", async () => {
  const repository = {
    list: jest.fn().mockResolvedValue([
      {
        createdAt: new Date(savedResponse.savedAt),
        listing: {
          ...listing,
          price: 1000000n,
          areaValue: { toString: () => "100" },
          propertyType: { name: "House" },
          locality: null,
          publishedAt: new Date(listing.publishedAt),
          description: "Not returned in the summary",
          furnishing: null,
        },
      },
      {
        createdAt: new Date("2026-12-03T00:00:00.000Z"),
        listing: {
          ...listing,
          id: "018f0000-0000-7000-8000-000000000003",
          price: null,
          areaValue: null,
          propertyType: { name: "House" },
          locality: null,
          publishedAt: new Date(listing.publishedAt),
          description: "Not returned in the summary",
          furnishing: null,
        },
      },
    ]),
  };
  const service = new SavedListingsService(repository);
  const response = await service.list(userId, { page: 1, pageSize: 1 });
  expect(savedListingListResponseSchema.safeParse(response).success).toBe(true);
  expect(response).toMatchObject({
    items: [{ savedAt: savedResponse.savedAt, listing: { id: listingId, price: "1000000" } }],
    page: 1,
    pageSize: 1,
    hasMore: true,
  });
  expect(response.items[0].listing).not.toHaveProperty("description");
  expect(repository.list).toHaveBeenCalledWith(userId, { page: 1, pageSize: 1 });
});

test("saves only public listings idempotently and scopes removal to the account", async () => {
  const savedRow = {
    createdAt: new Date(savedResponse.savedAt),
    listing: {},
  };
  const transaction = {
    listing: { findFirst: jest.fn().mockResolvedValue({ id: listingId }) },
    savedListing: { upsert: jest.fn().mockResolvedValue(savedRow) },
  };
  const prisma = {
    client: {
      $transaction: jest.fn((callback) => callback(transaction)),
      savedListing: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    },
  };
  const repository = new PrismaSavedListingsRepository(prisma);

  const firstSave = await repository.save(userId, listingId);
  const repeatedSave = await repository.save(userId, listingId);
  expect(firstSave.createdAt).toEqual(repeatedSave.createdAt);
  expect(transaction.listing.findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        id: listingId,
        status: "PUBLISHED",
        deletedAt: null,
        seller: { is: { status: "ACTIVE", deletedAt: null } },
      }),
    }),
  );
  expect(transaction.savedListing.upsert).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { userId_listingId: { userId, listingId } },
      create: { userId, listingId },
      update: {},
    }),
  );

  transaction.listing.findFirst.mockResolvedValueOnce(null);
  await expect(repository.save(userId, listingId)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(transaction.savedListing.upsert).toHaveBeenCalledTimes(2);

  await repository.remove(userId, listingId);
  expect(prisma.client.savedListing.deleteMany).toHaveBeenCalledWith({
    where: { userId, listingId },
  });
});

describe("saved listing HTTP boundaries", () => {
  let app;
  let savedListings;

  beforeEach(async () => {
    savedListings = {
      list: jest.fn().mockResolvedValue({
        items: [savedResponse],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      save: jest.fn().mockResolvedValue(savedResponse),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [SavedListingsController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) },
        },
        { provide: SavedListingsService, useValue: savedListings },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and scopes list/save/remove operations to the current user", async () => {
    await request(app.getHttpServer()).get("/saved-listings").expect(401);

    await request(app.getHttpServer())
      .get("/saved-listings?page=1&pageSize=10")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(savedListings.list).toHaveBeenCalledWith(userId, { page: 1, pageSize: 10 });

    await request(app.getHttpServer())
      .post("/saved-listings")
      .set("Cookie", "property_access=valid")
      .send({ listingId })
      .expect(201);
    expect(savedListings.save).toHaveBeenCalledWith(userId, { listingId });

    await request(app.getHttpServer())
      .delete(`/saved-listings/${listingId}`)
      .set("Cookie", "property_access=valid")
      .expect(204);
    expect(savedListings.remove).toHaveBeenCalledWith(userId, listingId);
  });

  test("rejects malformed inputs before invoking the saved-listings service", async () => {
    await request(app.getHttpServer())
      .post("/saved-listings")
      .set("Cookie", "property_access=valid")
      .send({ listingId: "not-a-uuid" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/saved-listings")
      .set("Cookie", "property_access=valid")
      .send({ listingId, unexpected: true })
      .expect(400);
    await request(app.getHttpServer())
      .delete("/saved-listings/not-a-uuid")
      .set("Cookie", "property_access=valid")
      .expect(400);
    expect(savedListings.save).not.toHaveBeenCalled();
    expect(savedListings.remove).not.toHaveBeenCalled();
  });
});
