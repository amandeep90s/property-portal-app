import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { adminReportListResponseSchema, adminReviewListResponseSchema } from "@repo/contracts";
import { AdminModerationController } from "@/admin/admin-moderation.controller.js";
import { AdminModerationService } from "@/admin/admin-moderation.service.js";
import { PrismaAdminModerationRepository } from "@/admin/repositories/prisma-admin-moderation.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const principal = {
  userId: "018f0000-0000-7000-8000-000000000001",
  adminSessionId: "018f0000-0000-7000-8000-000000000002",
};
const id = "018f0000-0000-7000-8000-000000000003";

describe("admin moderation API", () => {
  let app;
  let auth;
  let repository;
  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      listReviews: jest.fn().mockResolvedValue([
        {
          id,
          reviewerUserId: id,
          reviewedUserId: id,
          contextType: "USER",
          contextId: id,
          listingId: null,
          serviceId: null,
          rating: 4,
          review: null,
          status: "PENDING",
          createdAt: new Date("2026-01-01T00:00:00Z"),
        },
      ]),
      listReports: jest.fn().mockResolvedValue([
        {
          id,
          reporterUserId: null,
          targetType: "LISTING",
          targetId: id,
          reason: "SPAM",
          description: null,
          status: "OPEN",
          createdAt: new Date("2026-01-01T00:00:00Z"),
        },
      ]),
      changeReview: jest.fn().mockResolvedValue({ id, status: "HIDDEN" }),
      resolveReport: jest.fn().mockResolvedValue({ id, status: "RESOLVED" }),
    };
    const module = await Test.createTestingModule({
      controllers: [AdminModerationController],
      providers: [
        AccessTokenGuard,
        AdminModerationService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminModerationRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });
  afterEach(async () => app.close());

  test("requires an admin session and validates bounded queue queries", async () => {
    await request(app.getHttpServer()).get("/admin/reports").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: principal.userId });
    await request(app.getHttpServer()).get("/admin/reviews").set("Cookie", "property_access=user").expect(403);
    await request(app.getHttpServer())
      .get("/admin/reports?pageSize=51")
      .set("Cookie", "property_access=admin")
      .expect(400);
    await request(app.getHttpServer())
      .get("/admin/reviews?status=INVALID")
      .set("Cookie", "property_access=admin")
      .expect(400);
    const reviews = await request(app.getHttpServer())
      .get("/admin/reviews?status=PENDING")
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminReviewListResponseSchema.safeParse(reviews.body).success).toBe(true);
    expect(repository.listReviews).toHaveBeenCalledWith(principal, { page: 1, pageSize: 20, status: "PENDING" });
    const reports = await request(app.getHttpServer())
      .get("/admin/reports")
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminReportListResponseSchema.safeParse(reports.body).success).toBe(true);
  });

  test("validates decisions and uses the authenticated actor", async () => {
    await request(app.getHttpServer())
      .post(`/admin/reports/${id}/resolve`)
      .set("Cookie", "property_access=admin")
      .send({ status: "OPEN", reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/reviews/${id}/status`)
      .set("Cookie", "property_access=admin")
      .send({ status: "HIDDEN", reason: " " })
      .expect(400);
    await request(app.getHttpServer())
      .patch("/admin/reviews/bad/status")
      .set("Cookie", "property_access=admin")
      .send({ status: "HIDDEN", reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/reviews/${id}/status`)
      .set("Cookie", "property_access=admin")
      .set("X-User-Id", id)
      .send({ status: "HIDDEN", reason: "  test  " })
      .expect(200);
    expect(repository.changeReview).toHaveBeenCalledWith(principal, id, { status: "HIDDEN", reason: "test" });
    await request(app.getHttpServer())
      .post(`/admin/reports/${id}/resolve`)
      .set("Cookie", "property_access=admin")
      .send({ status: "RESOLVED", reason: "test" })
      .expect(200);
    expect(repository.resolveReport).toHaveBeenCalledWith(principal, id, { status: "RESOLVED", reason: "test" });
  });
});

test.each(["changeReview", "resolveReport"])("%s surfaces audit failures", async (method) => {
  const error = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([{ id, status: method === "changeReview" ? "HIDDEN" : "RESOLVED" }]),
    auditLog: { create: jest.fn().mockRejectedValue(error) },
  };
  const repository = new PrismaAdminModerationRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(
    repository[method](principal, id, {
      status: method === "changeReview" ? "HIDDEN" : "RESOLVED",
      reason: "test",
    }),
  ).rejects.toBe(error);
});
