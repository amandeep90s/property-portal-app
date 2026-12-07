import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { listingDuplicateReportResponseSchema } from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { ApplicationError } from "@/common/errors/application-error.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { ListingReportsController } from "@/listings/listing-reports.controller.js";
import { ListingReportsService } from "@/listings/listing-reports.service.js";
import { PrismaListingReportsRepository } from "@/listings/repositories/prisma-listing-reports.repository.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const listingId = "018f0000-0000-7000-8000-000000000001";
const sellerId = "018f0000-0000-7000-8000-000000000002";
const reporterId = "018f0000-0000-7000-8000-000000000003";
const reportId = "018f0000-0000-7000-8000-000000000004";
const createdAt = new Date("2026-12-07T00:00:00.000Z");

describe("listing duplicate report HTTP boundary", () => {
  let app;
  let auth;
  let reports;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue({ userId: reporterId }) };
    reports = {
      create: jest.fn().mockResolvedValue({
        id: reportId,
        status: "OPEN",
        createdAt: createdAt.toISOString(),
      }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ListingReportsController],
      providers: [
        ThrottlerGuard,
        OptionalAccessTokenGuard,
        { provide: AuthService, useValue: auth },
        { provide: ListingReportsService, useValue: reports },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("accepts visitor and authenticated reports and validates the response", async () => {
    const visitorResponse = await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-reports`)
      .send({ description: "  Potential duplicate  " })
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(listingDuplicateReportResponseSchema.safeParse(visitorResponse.body).success).toBe(true);
    expect(reports.create).toHaveBeenLastCalledWith(
      listingId,
      { description: "Potential duplicate" },
      undefined,
    );

    await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-reports`)
      .set("Cookie", "property_access=valid")
      .send({})
      .expect(201);
    expect(reports.create).toHaveBeenLastCalledWith(listingId, {}, reporterId);
  });

  test("rejects malformed IDs and invalid report bodies before creating a report", async () => {
    await request(app.getHttpServer())
      .post("/listings/not-a-uuid/duplicate-reports")
      .send({})
      .expect(400);
    await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-reports`)
      .send({ description: "  " })
      .expect(400);
    await request(app.getHttpServer())
      .post(`/listings/${listingId}/duplicate-reports`)
      .send({ reason: "SPAM" })
      .expect(400);
    expect(reports.create).not.toHaveBeenCalled();
  });
});

test("serializes report timestamps and surfaces repository failures", async () => {
  const repository = {
    create: jest.fn().mockResolvedValue({ id: reportId, status: "OPEN", createdAt }),
  };
  const service = new ListingReportsService(repository);

  await expect(service.create(listingId, {})).resolves.toEqual({
    id: reportId, status: "OPEN", createdAt: createdAt.toISOString(),
  });

  const error = new ApplicationError("NOT_FOUND", "Listing unavailable");
  repository.create.mockRejectedValueOnce(error);
  await expect(service.create(listingId, {})).rejects.toBe(error);
});

describe("listing duplicate report repository", () => {
  function makeRepository(listings) {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue(listings),
      report: {
        create: jest.fn().mockResolvedValue({ id: reportId, status: "OPEN", createdAt }),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const client = {
      $transaction: jest.fn((callback) => callback(transaction)),
    };
    return { repository: new PrismaListingReportsRepository({ client }), transaction };
  }

  test("creates an open duplicate report and audit entry in the transaction", async () => {
    const { repository, transaction } = makeRepository([{ id: listingId, sellerUserId: sellerId }]);

    await expect(repository.create(listingId, { description: "Duplicate" }, reporterId)).resolves.toEqual({
      id: reportId,
      status: "OPEN",
      createdAt,
    });
    expect(transaction.report.create).toHaveBeenCalledWith({
      data: {
        reporterUserId: reporterId,
        targetType: "LISTING",
        targetId: listingId,
        reason: "DUPLICATE_LISTING",
        status: "OPEN",
        description: "Duplicate",
      },
      select: { id: true, status: true, createdAt: true },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: reporterId,
        action: "LISTING_DUPLICATE_REPORTED",
        entityType: "REPORT",
        entityId: reportId,
        metadata: { listingId, reason: "DUPLICATE_LISTING" },
      },
    });
  });

  test("rejects unavailable listings and prevents owners from reporting themselves", async () => {
    const unavailable = makeRepository([]);
    await expect(unavailable.repository.create(listingId, {}))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(unavailable.transaction.report.create).not.toHaveBeenCalled();

    const ownListing = makeRepository([{ id: listingId, sellerUserId: reporterId }]);
    await expect(ownListing.repository.create(listingId, {}, reporterId))
      .rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(ownListing.transaction.report.create).not.toHaveBeenCalled();
  });

  test("does not suppress report failures when audit persistence fails", async () => {
    const auditError = new Error("audit database unavailable");
    const { repository, transaction } = makeRepository([{ id: listingId, sellerUserId: sellerId }]);
    transaction.auditLog.create.mockRejectedValue(auditError);

    await expect(repository.create(listingId, {}))
      .rejects.toBe(auditError);
  });
});
