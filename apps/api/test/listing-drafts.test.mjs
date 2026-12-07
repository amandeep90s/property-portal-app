import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import {
  listingDraftInputSchema,
  listingDraftResponseSchema,
  listingDetailsPatchSchema,
  listingDetailsResponseSchema,
  localityListResponseSchema,
  propertyTypeListResponseSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { resolveCatalogLocation } from "@/common/catalog-location.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { ListingDraftsController } = await import("@/listings/listing-drafts.controller.js");
const { ListingCatalogController } = await import("@/listings/listing-catalog.controller.js");
const { ApplicationError } = await import("@/common/errors/application-error.js");

const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const typeId = "018f0000-0000-7000-8000-000000000003";
const input = {
  title: "Test property",
  description: "Synthetic draft",
  purpose: "SALE",
  propertyTypeId: typeId,
  countryCode: "IN",
  stateCode: "PB",
  cityName: "Pathankot",
  priceType: "TOTAL",
};

test("resolves canonical catalog locations", () => {
  expect(resolveCatalogLocation("in", "pb", "pathankot")).toMatchObject({
    countryCode: "IN",
    countryName: "India",
    stateCode: "PB",
    stateName: "Punjab",
    cityName: "Pathankot",
  });
  expect(resolveCatalogLocation("IN", "PB", "No Such City")).toBeNull();
});

test("validates exact money, area pairs and server-controlled fields", () => {
  expect(listingDraftInputSchema.safeParse({ ...input, price: "0" }).success).toBe(true);
  expect(
    listingDraftInputSchema.safeParse({ ...input, price: "9223372036854775807" }).success,
  ).toBe(true);
  for (const price of ["-1", "1.5", "9223372036854775808", "invalid"]) {
    expect(listingDraftInputSchema.safeParse({ ...input, price }).success).toBe(false);
  }
  expect(listingDraftInputSchema.safeParse({ ...input, price: 1 }).success).toBe(false);
  expect(listingDraftInputSchema.safeParse({ ...input, areaValue: "100.25" }).success).toBe(false);
  expect(
    listingDraftInputSchema.safeParse({ ...input, areaValue: "100.25", areaUnit: "MARLA" }).success,
  ).toBe(true);
  expect(
    listingDraftInputSchema.safeParse({ ...input, areaValue: "0", areaUnit: "MARLA" }).success,
  ).toBe(false);
  expect(
    listingDraftInputSchema.safeParse({ ...input, areaValue: "999999999999.99", areaUnit: "SQFT" })
      .success,
  ).toBe(true);
  expect(
    listingDraftInputSchema.safeParse({ ...input, areaValue: "1000000000000", areaUnit: "SQFT" })
      .success,
  ).toBe(false);
  expect(
    listingDraftInputSchema.safeParse({ ...input, areaValue: "1.001", areaUnit: "SQFT" }).success,
  ).toBe(false);
  expect(listingDraftInputSchema.safeParse({ ...input, status: "PUBLISHED" }).success).toBe(false);
  expect(listingDraftInputSchema.safeParse({ ...input, sellerUserId: userId }).success).toBe(false);
});

test("validates details without losing money precision or accepting unsupported fields", () => {
  expect(listingDetailsPatchSchema.safeParse({
    availabilityDate: "2028-02-29",
    depositAmountInr: "9223372036854775807",
    pgSharingCapacity: 2,
  }).success).toBe(true);
  for (const patch of [
    {},
    { availabilityDate: "2027-02-29" },
    { availabilityDate: "0000-01-01" },
    { depositAmountInr: "9223372036854775808" },
    { maintenanceAmountInr: 100 },
    { brokerageAmountInr: "-1" },
    { pgSharingCapacity: 0 },
    { totalFloors: -1 },
    { tenantPreferences: { gender: "test" } },
    { roadWidth: "10" },
  ]) {
    expect(listingDetailsPatchSchema.safeParse(patch).success).toBe(false);
  }
  expect(listingDetailsPatchSchema.safeParse({ parking: false, depositAmountInr: null }).success)
    .toBe(true);
});

test("serializes private details amounts and calendar dates exactly", async () => {
  const row = {
    availabilityDate: new Date("2028-02-29T00:00:00.000Z"),
    depositAmountInr: 9223372036854775807n,
    maintenanceAmountInr: 0n,
    maintenanceIncluded: false,
    brokerageAmountInr: null,
    brokerageDisclosure: "UNKNOWN",
    pgPriceBasis: "PER_BED",
    pgSharingCapacity: 2,
    pgMeals: "OPTIONAL",
    reraRegistrationNumber: null,
    plotDimensions: null,
    facing: null,
    floorNumber: -1,
    totalFloors: 2,
    constructionYear: 2020,
    possessionStatus: null,
    parking: false,
    gatedCommunity: null,
  };
  const repository = { findDetails: jest.fn().mockResolvedValue(row) };
  const service = new ListingDraftsService(repository);
  const response = await service.findDetails(userId, listingId);
  expect(listingDetailsResponseSchema.safeParse(response).success).toBe(true);
  expect(response).toMatchObject({
    availabilityDate: "2028-02-29",
    depositAmountInr: "9223372036854775807",
    maintenanceAmountInr: "0",
    parking: false,
  });
  repository.findDetails.mockResolvedValueOnce(null);
  expect(await service.findDetails(userId, listingId)).toBeNull();
});

test("returns exact price and area strings and hides other listing fields", async () => {
  const row = {
    ...input,
    id: listingId,
    slug: "test-property-id",
    status: "DRAFT",
    countryName: "India",
    stateName: "Punjab",
    localityId: null,
    address: "Private address",
    price: 9223372036854775807n,
    negotiable: false,
    areaValue: { toString: () => "100.25" },
    areaUnit: "MARLA",
    areaBasis: "PLOT",
    bedrooms: null,
    bathrooms: null,
    furnishing: null,
    createdAt: new Date("2030-01-01T00:00:00Z"),
    updatedAt: new Date("2030-01-01T00:00:00Z"),
    sellerUserId: userId,
  };
  const repository = { find: jest.fn().mockResolvedValue(row) };
  const service = new ListingDraftsService(repository);
  const response = await service.find(userId, listingId);
  expect(listingDraftResponseSchema.safeParse(response).success).toBe(true);
  expect(response.price).toBe("9223372036854775807");
  expect(response.areaValue).toBe("100.25");
  expect(response).not.toHaveProperty("sellerUserId");
});

test("returns only valid locality aliases", async () => {
  const repository = {
    listLocalities: jest
      .fn()
      .mockResolvedValue([
        {
          id: listingId,
          name: "Synthetic",
          slug: "synthetic",
          aliases: ["Alternate"],
          postalCode: null,
        },
      ]),
  };
  const service = new ListingDraftsService(repository);
  const query = {
    countryCode: "IN",
    stateCode: "PB",
    cityName: "Pathankot",
    page: 1,
    pageSize: 20,
  };
  expect(localityListResponseSchema.safeParse(await service.localities(query)).success).toBe(true);
  repository.listLocalities.mockResolvedValueOnce([
    {
      id: listingId,
      name: "Synthetic",
      slug: "synthetic",
      aliases: { bad: "shape" },
      postalCode: null,
    },
  ]);
  await expect(service.localities(query)).rejects.toThrow("Stored locality aliases are invalid");
});

test("preserves typed repository draft failures and rethrows unknown errors", async () => {
  const cases = [
    "SESSION_INVALID",
    "CAPABILITY_REQUIRED",
    "FORBIDDEN",
    "NOT_FOUND",
    "INVALID_INPUT",
    "CONFLICT",
    "RATE_LIMITED",
    "SERVICE_UNAVAILABLE",
  ];

  for (const code of cases) {
    const repository = {
      find: jest.fn().mockRejectedValue(new ApplicationError(code, "Draft operation failed")),
    };
    const service = new ListingDraftsService(repository);

    await expect(service.find(userId, listingId)).rejects.toMatchObject({ code });
  }

  const validationIssues = [{ path: "price", message: "Expected a positive integer" }];
  const validationRepository = {
    update: jest
      .fn()
      .mockRejectedValue(
        new ApplicationError("INVALID_INPUT", "Validation failed", validationIssues),
      ),
  };
  const validationService = new ListingDraftsService(validationRepository);
  await expect(validationService.update(userId, listingId, { price: "invalid" })).rejects.toMatchObject({
    code: "INVALID_INPUT",
    message: "Validation failed",
    issues: validationIssues,
  });

  const unexpected = new Error("database unavailable");
  const repository = { find: jest.fn().mockRejectedValue(unexpected) };
  const service = new ListingDraftsService(repository);
  await expect(service.find(userId, listingId)).rejects.toBe(unexpected);
});

describe("listing draft HTTP boundaries", () => {
  let app;
  let service;

  beforeEach(async () => {
    service = {
      create: jest.fn().mockResolvedValue({ id: listingId, status: "DRAFT" }),
      list: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
      find: jest.fn().mockResolvedValue({ id: listingId, status: "DRAFT" }),
      update: jest.fn().mockResolvedValue({ id: listingId, status: "DRAFT" }),
      remove: jest.fn().mockResolvedValue(undefined),
      findDetails: jest.fn().mockResolvedValue(null),
      updateDetails: jest.fn().mockResolvedValue({ pgSharingCapacity: 2 }),
      propertyTypes: jest.fn().mockResolvedValue({
        items: [{ id: typeId, name: "Plot", slug: "plot", purposes: ["SALE"] }],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      localities: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ListingCatalogController, ListingDraftsController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) },
        },
        { provide: ListingDraftsService, useValue: service },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("protects and validates draft deletion", async () => {
    await request(app.getHttpServer()).delete(`/listings/drafts/${listingId}`).expect(401);
    await request(app.getHttpServer())
      .delete("/listings/drafts/not-an-id")
      .set("Cookie", "property_access=valid")
      .expect(400);
    const response = await request(app.getHttpServer())
      .delete(`/listings/drafts/${listingId}`)
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .expect("Cache-Control", "no-store")
      .expect(204);
    expect(response.text).toBe("");
    expect(service.remove).toHaveBeenCalledTimes(1);
    expect(service.remove).toHaveBeenCalledWith(userId, listingId);
  });

  test("protects and validates private details routes", async () => {
    await request(app.getHttpServer()).get(`/listings/drafts/${listingId}/details`).expect(401);
    await request(app.getHttpServer())
      .patch(`/listings/drafts/${listingId}/details`)
      .set("Cookie", "property_access=valid")
      .send({ pgSharingCapacity: 0 })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/listings/drafts/${listingId}/details`)
      .set("Cookie", "property_access=valid")
      .send({ pgSharingCapacity: 2 })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(service.updateDetails).toHaveBeenCalledWith(userId, listingId, { pgSharingCapacity: 2 });
  });

  test("requires auth and ignores claims in headers while rejecting controlled fields", async () => {
    await request(app.getHttpServer()).post("/listings/drafts").send(input).expect(401);
    await request(app.getHttpServer())
      .post("/listings/drafts")
      .set("Cookie", "property_access=valid")
      .send({ ...input, status: "PUBLISHED" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/listings/drafts")
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .send(input)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(service.create).toHaveBeenCalledWith(userId, input);
  });

  test("validates draft ids and partial updates without accepting seller changes", async () => {
    await request(app.getHttpServer())
      .patch("/listings/drafts/not-an-id")
      .set("Cookie", "property_access=valid")
      .send({ title: "Changed" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/listings/drafts/${listingId}`)
      .set("Cookie", "property_access=valid")
      .send({ sellerUserId: userId })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/listings/drafts/${listingId}`)
      .set("Cookie", "property_access=valid")
      .send({ price: null })
      .expect(200);
    expect(service.update).toHaveBeenCalledWith(userId, listingId, { price: null });
  });

  test("exposes bounded public catalogs and private draft reads", async () => {
    const response = await request(app.getHttpServer())
      .get("/property-types?purpose=SALE")
      .expect(200);
    expect(propertyTypeListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(service.propertyTypes).toHaveBeenCalledWith({ purpose: "SALE", page: 1, pageSize: 20 });
    await request(app.getHttpServer())
      .get("/localities?countryCode=IN&stateCode=PB&cityName=Pathankot")
      .expect(200);
    await request(app.getHttpServer()).get("/listings/drafts").expect(401);
    await request(app.getHttpServer())
      .get(`/listings/drafts/${listingId}`)
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(service.find).toHaveBeenCalledWith(userId, listingId);
  });
});
