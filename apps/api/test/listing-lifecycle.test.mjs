import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { listingLifecycleResponseSchema, publicListingQuerySchema, publicListingResponseSchema } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { ListingPublicationService, resolveListingLifetimeDays } from "@/listings/listing-publication.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { ListingPublicationController } = await import("@/listings/listing-publication.controller.js");
const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const lifecycleResponse = {
  id: listingId,
  status: "PUBLISHED",
  expiresAt: "2027-03-07T00:00:00.000Z",
  lastConfirmedAvailableAt: "2026-12-07T00:00:00.000Z",
  updatedAt: "2026-12-07T00:00:00.000Z",
};

test("validates the configurable listing lifetime and defaults to 90 days", () => {
  expect(resolveListingLifetimeDays(undefined)).toBe(90);
  expect(resolveListingLifetimeDays("60")).toBe(60);
  expect(resolveListingLifetimeDays("75")).toBe(75);
  expect(resolveListingLifetimeDays("90")).toBe(90);
  for (const value of ["", "59", "91", "90.5", "invalid"]) {
    expect(() => resolveListingLifetimeDays(value)).toThrow(
      "LISTING_LIFETIME_DAYS must be an integer from 60 through 90",
    );
  }
});

test("validates normalized public listing area ranges", () => {
  expect(
    publicListingQuerySchema.safeParse({
      page: 1,
      pageSize: 12,
      minAreaSqm: "50",
      maxAreaSqm: "120",
      sort: "newest",
    }).success,
  ).toBe(true);

  expect(
    publicListingQuerySchema.safeParse({
      page: 1,
      pageSize: 12,
      minAreaSqm: "121",
      maxAreaSqm: "120",
      sort: "newest",
    }).success,
  ).toBe(false);

  expect(
    publicListingQuerySchema.safeParse({
      page: 1,
      pageSize: 12,
      minAreaSqm: "0",
      sort: "newest",
    }).success,
  ).toBe(false);
});

test("restores images on pause, removes private copies on resume and resets photos on renewal", async () => {
  const timestamp = new Date("2026-12-07T00:00:00.000Z");
  const lifecycleRow = (status) => ({
    id: listingId,
    status,
    expiresAt: timestamp,
    lastConfirmedAvailableAt: timestamp,
    updatedAt: timestamp,
  });
  const repository = {
    pause: jest.fn().mockResolvedValue(lifecycleRow("PAUSED")),
    confirmAvailability: jest.fn(async (_userId, _listingId, beforeCommit) => {
      await beforeCommit(listingId);
      return lifecycleRow("PUBLISHED");
    }),
    renew: jest.fn().mockResolvedValue(lifecycleRow("DRAFT")),
  };
  const images = {
    restoreListingImages: jest.fn().mockResolvedValue(undefined),
    promoteListingImages: jest.fn().mockResolvedValue(undefined),
    removePrivateListingImages: jest.fn().mockResolvedValue(undefined),
    resetForReupload: jest.fn().mockResolvedValue(undefined),
  };
  const service = new ListingPublicationService(repository, { get: () => "90" }, images);

  await service.pause(userId, listingId);
  expect(images.restoreListingImages).toHaveBeenCalledWith(listingId);

  await service.confirmAvailability(userId, listingId);
  expect(images.promoteListingImages).toHaveBeenCalledWith(listingId);
  expect(images.removePrivateListingImages).toHaveBeenCalledWith(listingId);

  await service.renew(userId, listingId);
  expect(images.resetForReupload).toHaveBeenCalledWith(userId, listingId);
});

test.each([
  {
    username: "test-seller",
    fullName: "Test Seller",
    phone: "private-phone",
    email: "private-email",
    profileImageKey: "private-storage-key",
  },
  null,
])("public listing details expose only a public seller reference: %j", async (profile) => {
  const service = new ListingPublicationService(
    {
      findPublic: jest.fn().mockResolvedValue({
        id: listingId,
        slug: "test-property",
        title: "Test property",
        description: "Synthetic property description.",
        purpose: "SALE",
        propertyType: { name: "House" },
        countryCode: "IN",
        countryName: "India",
        stateCode: "PB",
        stateName: "Punjab",
        cityName: "Pathankot",
        locality: { name: "Test locality" },
        price: 0n,
        priceType: "TOTAL",
        negotiable: false,
        areaValue: null,
        areaUnit: null,
        areaBasis: "UNSPECIFIED",
        bedrooms: 0,
        bathrooms: null,
        furnishing: null,
        publishedAt: new Date("2026-12-08T00:00:00.000Z"),
        seller: { profile, phone: "private-phone", email: "private-email" },
        address: "private-address",
        latitude: 32.2,
        longitude: 75.6,
      }),
    },
    {},
    {},
  );

  const response = await service.findPublic("test-property");
  expect(publicListingResponseSchema.safeParse(response).success).toBe(true);
  expect(response.seller).toEqual(profile ? { username: "test-seller", fullName: "Test Seller" } : null);
  expect(response.price).toBe("0");
  expect(response.bedrooms).toBe(0);
  expect(response).not.toHaveProperty("address");
  expect(response).not.toHaveProperty("latitude");
  expect(response).not.toHaveProperty("longitude");
  expect(JSON.stringify(response)).not.toContain("private-");
});

describe("seller listing lifecycle HTTP boundaries", () => {
  let app;
  let publication;

  beforeEach(async () => {
    publication = {
      renew: jest.fn().mockResolvedValue({ ...lifecycleResponse, status: "DRAFT" }),
      markSold: jest.fn().mockResolvedValue({ ...lifecycleResponse, status: "SOLD" }),
      markRented: jest.fn().mockResolvedValue({ ...lifecycleResponse, status: "RENTED" }),
      markLeased: jest.fn().mockResolvedValue({ ...lifecycleResponse, status: "LEASED" }),
      pause: jest.fn().mockResolvedValue({ ...lifecycleResponse, status: "PAUSED" }),
      confirmAvailability: jest.fn().mockResolvedValue(lifecycleResponse),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ListingPublicationController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) },
        },
        { provide: ListingPublicationService, useValue: publication },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test.each([
    ["renew", "renew", "DRAFT"],
    ["mark-sold", "markSold", "SOLD"],
    ["mark-rented", "markRented", "RENTED"],
    ["mark-leased", "markLeased", "LEASED"],
    ["pause", "pause", "PAUSED"],
    ["confirm-availability", "confirmAvailability", "PUBLISHED"],
  ])("protects and validates the %s action", async (path, method, status) => {
    await request(app.getHttpServer()).post(`/listings/${listingId}/${path}`).expect(401);
    await request(app.getHttpServer())
      .post(`/listings/not-an-id/${path}`)
      .set("Cookie", "property_access=valid")
      .expect(400);

    const response = await request(app.getHttpServer())
      .post(`/listings/${listingId}/${path}`)
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(listingLifecycleResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body.status).toBe(status);
    expect(publication[method]).toHaveBeenCalledWith(userId, listingId);
  });
});
