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

const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const candidateId = "018f0000-0000-7000-8000-000000000003";
const admin = { userId, adminSessionId: "018f0000-0000-7000-8000-000000000004" };

describe("duplicate review and appeal HTTP boundaries", () => {
  let app;
  let service;
  let auth;
  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(admin) };
    service = {
      candidates: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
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
      providers: [ThrottlerGuard, AccessTokenGuard,
        { provide: AuthService, useValue: auth },
        { provide: ListingDuplicatesService, useValue: service }],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  test("admin operations require an MFA principal before accessing the repository", async () => {
    const repository = { listCandidates: jest.fn(), resolveCandidate: jest.fn() };
    const service = new ListingDuplicatesService(repository);
    await expect(service.candidates({ userId }, { page: 1, pageSize: 20 })).rejects.toThrow();
    expect(() => service.resolveCandidate({ userId }, candidateId, {
      status: "NOT_DUPLICATE", reason: "test",
    })).toThrow();
    expect(repository.listCandidates).not.toHaveBeenCalled();
    expect(repository.resolveCandidate).not.toHaveBeenCalled();
  });
  afterEach(async () => app.close());

  test("requires authentication and validates decision inputs", async () => {
    await request(app.getHttpServer()).get("/admin/listing-duplicate-candidates").expect(401);
    await request(app.getHttpServer()).post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin").send({ status: "DUPLICATE", reason: "test" }).expect(400);
    await request(app.getHttpServer()).post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin").send({ status: "NOT_DUPLICATE", listingId, reason: "test" }).expect(400);
    await request(app.getHttpServer()).post(`/admin/listing-duplicate-candidates/${candidateId}/resolve`)
      .set("Cookie", "property_access=admin").send({ status: "DUPLICATE", listingId, reason: "  test  " })
      .expect("Cache-Control", "no-store").expect(200);
    expect(service.resolveCandidate).toHaveBeenCalledWith(admin, candidateId, {
      status: "DUPLICATE", listingId, reason: "test",
    });
  });

  test("validates appeals and passes the authenticated seller identity", async () => {
    auth.verifyAccessToken.mockResolvedValue({ userId });
    await request(app.getHttpServer()).post(`/listings/${listingId}/duplicate-appeals`)
      .set("Cookie", "property_access=seller").send({ candidateId, reason: " " }).expect(400);
    await request(app.getHttpServer()).post(`/listings/${listingId}/duplicate-appeals`)
      .set("Cookie", "property_access=seller").send({ candidateId, reason: "different properties" }).expect(201);
    expect(service.createAppeal).toHaveBeenCalledWith({ userId }, listingId, {
      candidateId, reason: "different properties",
    });
  });
});
