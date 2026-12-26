import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { AdminListingDuplicatesController } = await import("@/admin/admin-listing-duplicates.controller.js");
const { AccessTokenGuard } = await import("@/auth/access-token.guard.js");
const { AuthService } = await import("@/auth/auth.service.js");
const { ListingDuplicatesController } = await import("@/listings/listing-duplicates.controller.js");
const { ListingDuplicatesService } = await import("@/listings/listing-duplicates.service.js");
const { ListingImagesService } = await import("@/listings/listing-images.service.js");
const { scoreDuplicateCandidate } = await import("@/listings/duplicate-matching.js");
const { duplicateMaterialChanges } = await import("@/listings/duplicate-material-changes.js");
const { needsDuplicateRecheck } = await import("@/listings/duplicate-recheck.js");

const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const candidateId = "018f0000-0000-7000-8000-000000000003";
const admin = { userId, adminSessionId: "018f0000-0000-7000-8000-000000000004" };

function matchingListing(overrides = {}) {
  return {
    id: listingId,
    sellerUserId: userId,
    title: "Sunny plot near market",
    description: "Residential plot with road access",
    purpose: "SALE",
    propertyTypeId: "018f0000-0000-7000-8000-000000000005",
    countryCode: "IN",
    stateCode: "PB",
    cityName: "Pathankot",
    localityId: "018f0000-0000-7000-8000-000000000006",
    areaValue: "100",
    areaSqmNormalized: null,
    areaUnit: "MARLA",
    areaBasis: "PLOT",
    imageHashes: [],
    ...overrides,
  };
}

describe("duplicate candidate matching", () => {
  test("requires a fresh review after either listing changes, but retains pending reviews", () => {
    const candidate = {
      status: "NOT_DUPLICATE",
      firstMatchRevision: 1,
      secondMatchRevision: 2,
      firstRevision: 1,
      secondRevision: 2,
    };
    expect(needsDuplicateRecheck(candidate)).toBe(false);
    expect(needsDuplicateRecheck({ ...candidate, firstRevision: 2 })).toBe(true);
    expect(needsDuplicateRecheck({ ...candidate, secondRevision: 3 })).toBe(true);
    expect(needsDuplicateRecheck({ ...candidate, status: "PENDING", firstRevision: 2 })).toBe(false);
  });

  test("identifies actual matching-field changes rather than submitted fields", () => {
    const listing = matchingListing();
    expect(
      duplicateMaterialChanges(listing, {
        ...listing,
        title: "Another property",
        localityId: null,
        areaValue: { toString: () => "120" },
      }),
    ).toEqual(["title", "localityId", "areaValue"]);
    expect(duplicateMaterialChanges({ ...listing, areaValue: { toString: () => "100" } }, listing)).toEqual([]);
    expect(duplicateMaterialChanges({ ...listing, areaSqmNormalized: "20" }, listing)).toEqual(["areaSqmNormalized"]);
  });

  test("scores normalized same-locality matches as review candidates only", () => {
    const submitted = matchingListing();
    const candidate = matchingListing({
      id: candidateId,
      sellerUserId: "018f0000-0000-7000-8000-000000000007",
      title: "Sunny plot, near market",
      description: "Residential plot with road access!",
    });

    expect(scoreDuplicateCandidate(submitted, candidate)).toMatchObject({
      similarityScore: expect.any(Number),
      matchedSignals: {
        sameSeller: false,
        sameLocality: true,
        titleSimilarity: 1,
        descriptionSimilarity: 1,
      },
    });
  });

  test("requires a strong text or image signal and a location or area anchor", () => {
    const submitted = matchingListing();
    expect(
      scoreDuplicateCandidate(
        submitted,
        matchingListing({
          id: candidateId,
          localityId: "018f0000-0000-7000-8000-000000000008",
          title: "Different apartment",
          description: "Completely unrelated description",
          areaValue: "500",
          areaUnit: "SQFT",
          areaBasis: "BUILT_UP",
        }),
      ),
    ).toBeNull();
  });

  test("does not compare different purpose or property categories", () => {
    const submitted = matchingListing();
    expect(
      scoreDuplicateCandidate(
        submitted,
        matchingListing({
          id: candidateId,
          purpose: "RENT",
        }),
      ),
    ).toBeNull();
    expect(
      scoreDuplicateCandidate(
        submitted,
        matchingListing({
          id: candidateId,
          propertyTypeId: "018f0000-0000-7000-8000-000000000009",
        }),
      ),
    ).toBeNull();
  });

  test("rejects malformed stored image hashes rather than silently ignoring them", () => {
    expect(() =>
      scoreDuplicateCandidate(
        matchingListing({ imageHashes: ["bad-hash"] }),
        matchingListing({ id: candidateId, imageHashes: ["0000000000000000"] }),
      ),
    ).toThrow("Stored listing image perceptual hash is invalid");
  });
});

describe("duplicate review and appeal HTTP boundaries", () => {
  let app;
  let service;
  let auth;
  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(admin) };
    service = {
      candidates: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
      comparison: jest.fn().mockResolvedValue({ candidateId }),
      comparisonImages: jest.fn().mockResolvedValue({ listing: { items: [] }, candidateListing: { items: [] } }),
      startReview: jest.fn(),
      resolveCandidate: jest.fn().mockResolvedValue({ id: candidateId, status: "DUPLICATE" }),
      appeals: jest.fn(),
      resolveAppeal: jest.fn(),
      sellerDecisions: jest.fn(),
      sellerAppeals: jest.fn(),
      createAppeal: jest.fn().mockResolvedValue({ id: userId, candidateId, listingId, status: "PENDING" }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [AdminListingDuplicatesController, ListingDuplicatesController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        { provide: AuthService, useValue: auth },
        { provide: ListingDuplicatesService, useValue: service },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  test("admin operations require an admin principal before accessing the repository", async () => {
    const repository = {
      listCandidates: jest.fn(),
      comparison: jest.fn(),
      comparisonImages: jest.fn(),
      resolveCandidate: jest.fn(),
    };
    const service = new ListingDuplicatesService(repository);
    await expect(service.candidates({ userId }, { page: 1, pageSize: 20 })).rejects.toThrow();
    expect(() => service.comparison({ userId }, candidateId)).toThrow();
    await expect(service.comparisonImages({ userId }, candidateId)).rejects.toThrow();
    expect(() =>
      service.resolveCandidate({ userId }, candidateId, {
        status: "NOT_DUPLICATE",
        reason: "test",
      }),
    ).toThrow();
    expect(repository.listCandidates).not.toHaveBeenCalled();
    expect(repository.comparison).not.toHaveBeenCalled();
    expect(repository.comparisonImages).not.toHaveBeenCalled();
    expect(repository.resolveCandidate).not.toHaveBeenCalled();
  });

  test("restores images to private storage when a published listing returns to duplicate review", async () => {
    const listing = { id: listingId, status: "PENDING_REVIEW" };
    const repository = { startReview: jest.fn().mockResolvedValue(listing) };
    const images = { restoreListingImages: jest.fn().mockResolvedValue(undefined) };
    const service = new ListingDuplicatesService(repository, images);

    await expect(service.startReview(admin, candidateId, { listingId, reason: "credible match" })).resolves.toBe(
      listing,
    );
    expect(repository.startReview).toHaveBeenCalledWith(admin, candidateId, {
      listingId,
      reason: "credible match",
    });
    expect(images.restoreListingImages).toHaveBeenCalledWith(listingId);
  });

  test("signs each authorized side without returning storage keys", async () => {
    const image = {
      id: listingId,
      storageKey: "listing-images/private.jpg",
      sortOrder: 0,
      isCover: true,
      width: 100,
      height: 100,
    };
    const repository = {
      comparisonImages: jest.fn().mockResolvedValue({ listing: [image], candidateListing: [] }),
    };
    const storage = { signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
    const values = {
      LISTING_IMAGES_ENABLED: "true",
      PRIVATE_LISTING_UPLOADS_BUCKET: "test-bucket",
      R2_REGION: "auto",
      R2_ENDPOINT: "https://account123.r2.cloudflarestorage.com",
      PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID: "test-access-key",
      PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY: "test-secret-key",
    };
    const signer = new ListingImagesService({}, storage, { get: (name) => values[name] }, {});
    const service = new ListingDuplicatesService(repository, signer);
    const result = await service.comparisonImages(admin, candidateId);
    expect(repository.comparisonImages).toHaveBeenCalledWith(admin, candidateId);
    expect(result.listing.items[0]).not.toHaveProperty("storageKey");
    expect(result.listing.items[0]).toMatchObject({ url: "https://example.test/signed", expiresInSeconds: 60 });
    expect(storage.signedReadUrl).toHaveBeenCalledTimes(1);
    expect(result.candidateListing.items).toEqual([]);
  });
  afterEach(async () => app.close());

  test("requires authentication and validates decision inputs", async () => {
    await request(app.getHttpServer()).get("/admin/listing-duplicate-candidates").expect(401);
    await request(app.getHttpServer())
      .post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin")
      .send({ status: "DUPLICATE", reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin")
      .send({ status: "NOT_DUPLICATE", listingId, reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin")
      .send({ status: "DUPLICATE", listingId, reason: "  test  " })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(service.resolveCandidate).toHaveBeenCalledWith(admin, candidateId, {
      status: "DUPLICATE",
      listingId,
      reason: "test",
    });
  });

  test("requires authentication and a valid candidate ID for comparison", async () => {
    await request(app.getHttpServer()).get(`/admin/listing-duplicate-candidates/${candidateId}/comparison`).expect(401);
    await request(app.getHttpServer())
      .get("/admin/listing-duplicate-candidates/not-a-uuid/comparison")
      .set("Cookie", "property_access=admin")
      .expect(400);
    await request(app.getHttpServer())
      .get(`/admin/listing-duplicate-candidates/${candidateId}/comparison`)
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(service.comparison).toHaveBeenCalledWith(admin, candidateId);
  });

  test("requires authentication and a valid candidate ID for comparison images", async () => {
    await request(app.getHttpServer()).get(`/admin/listing-duplicate-candidates/${candidateId}/images`).expect(401);
    await request(app.getHttpServer())
      .get("/admin/listing-duplicate-candidates/not-a-uuid/images")
      .set("Cookie", "property_access=admin")
      .expect(400);
    const response = await request(app.getHttpServer())
      .get(`/admin/listing-duplicate-candidates/${candidateId}/images`)
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(response.body).toEqual({ listing: { items: [] }, candidateListing: { items: [] } });
    expect(service.comparisonImages).toHaveBeenCalledWith(admin, candidateId);
  });

  test("validates appeals and passes the authenticated seller identity", async () => {
    auth.verifyAccessToken.mockResolvedValue({ userId });
    await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-appeals`)
      .set("Cookie", "property_access=seller")
      .send({ candidateId, reason: " " })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-appeals`)
      .set("Cookie", "property_access=seller")
      .send({ candidateId, reason: "different properties" })
      .expect(201);
    expect(service.createAppeal).toHaveBeenCalledWith({ userId }, listingId, {
      candidateId,
      reason: "different properties",
    });
  });
});
