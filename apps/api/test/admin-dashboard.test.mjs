import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { adminDashboardResponseSchema } from "@repo/contracts";
import { AdminDashboardController } from "@/admin/admin-dashboard.controller.js";
import { AdminDashboardService } from "@/admin/admin-dashboard.service.js";
import { PrismaAdminDashboardRepository } from "@/admin/repositories/prisma-admin-dashboard.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const principal = {
  userId: "018f0000-0000-7000-8000-000000000001",
  adminSessionId: "018f0000-0000-7000-8000-000000000002",
};

describe("admin dashboard API", () => {
  let app;
  let auth;
  let repository;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      getDashboard: jest.fn().mockResolvedValue({
        verificationPending: 2n,
        verificationUnderReview: 1n,
        listingPendingReview: null,
        listingPublished: null,
        listingActiveInventory: null,
        userTotal: 7n,
        checkedSellerTotal: null,
        enquiryTotal: null,
        enquiryValid: null,
        enquirySpam: null,
        enquiryContactRevealed: null,
      }),
    };
    const module = await Test.createTestingModule({
      controllers: [AdminDashboardController],
      providers: [
        AccessTokenGuard,
        AdminDashboardService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminDashboardRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires an admin session and returns scoped counts without caching", async () => {
    await request(app.getHttpServer()).get("/admin/dashboard").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: principal.userId });
    await request(app.getHttpServer()).get("/admin/dashboard").set("Cookie", "property_access=owner").expect(403);
    expect(repository.getDashboard).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get("/admin/dashboard")
      .set("Cookie", "property_access=admin")
      .set("X-User-Id", "another-user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(repository.getDashboard).toHaveBeenCalledWith(principal);
    expect(adminDashboardResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body).toEqual({
      verificationQueue: { pending: 2, underReview: 1 },
      listings: null,
      users: { total: 7 },
      sellers: null,
      enquiries: null,
    });
  });

  test("rejects unsafe or inconsistent stored counts", async () => {
    repository.getDashboard.mockResolvedValueOnce({
      verificationPending: 9007199254740992n,
      verificationUnderReview: 0n,
      listingPendingReview: null,
      listingPublished: null,
      listingActiveInventory: null,
      userTotal: null,
      checkedSellerTotal: null,
      enquiryTotal: null,
      enquiryValid: null,
      enquirySpam: null,
      enquiryContactRevealed: null,
    });
    await expect(new AdminDashboardService(repository).getDashboard(principal)).rejects.toThrow(
      "Invalid dashboard count",
    );
    repository.getDashboard.mockResolvedValueOnce({
      verificationPending: null,
      verificationUnderReview: null,
      listingPendingReview: null,
      listingPublished: null,
      listingActiveInventory: null,
      userTotal: null,
      checkedSellerTotal: null,
      enquiryTotal: 1n,
      enquiryValid: null,
      enquirySpam: null,
      enquiryContactRevealed: 1n,
    });
    await expect(new AdminDashboardService(repository).getDashboard(principal)).rejects.toThrow(
      "Invalid dashboard count",
    );
    repository.getDashboard.mockResolvedValueOnce({
      verificationPending: 0n,
      verificationUnderReview: null,
      listingPendingReview: null,
      listingPublished: null,
      listingActiveInventory: null,
      userTotal: null,
      checkedSellerTotal: null,
      enquiryTotal: null,
      enquiryValid: null,
      enquirySpam: null,
      enquiryContactRevealed: null,
    });
    await expect(new AdminDashboardService(repository).getDashboard(principal)).rejects.toThrow(
      "Invalid dashboard count",
    );
  });

  test("returns listing and enquiry metrics independently of user and verification metrics", async () => {
    repository.getDashboard.mockResolvedValueOnce({
      verificationPending: null,
      verificationUnderReview: null,
      listingPendingReview: 0n,
      listingPublished: 3n,
      listingActiveInventory: 2n,
      userTotal: null,
      checkedSellerTotal: 2n,
      enquiryTotal: 4n,
      enquiryValid: 3n,
      enquirySpam: 1n,
      enquiryContactRevealed: 3n,
    });
    const response = await request(app.getHttpServer())
      .get("/admin/dashboard")
      .set("Cookie", "property_access=admin")
      .expect(200);
    expect(adminDashboardResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body).toEqual({
      verificationQueue: null,
      listings: { pendingReview: 0, published: 3, activeInventory: 2 },
      users: null,
      sellers: { checkedWithPublishedListing: 2 },
      enquiries: { total: 4, valid: 3, spam: 1, contactRevealed: 3 },
    });
  });
});

test("surfaces dashboard audit failures", async () => {
  const auditError = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([
      {
        verificationPending: 0n,
        verificationUnderReview: 0n,
        listingPendingReview: null,
        listingPublished: null,
        listingActiveInventory: null,
        userTotal: null,
        checkedSellerTotal: null,
        enquiryTotal: null,
        enquiryValid: null,
        enquirySpam: null,
        enquiryContactRevealed: null,
      },
    ]),
    auditLog: { create: jest.fn().mockRejectedValue(auditError) },
  };
  const repository = new PrismaAdminDashboardRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.getDashboard(principal)).rejects.toBe(auditError);
});
