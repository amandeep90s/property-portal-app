import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import {
  adminVerificationDecisionResponseSchema,
  adminVerificationQueueResponseSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AdminVerificationsController } from "@/admin/admin-verifications.controller.js";
import { AdminVerificationsService } from "@/admin/admin-verifications.service.js";
import { PrismaAdminVerificationsRepository } from "@/admin/repositories/prisma-admin-verifications.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const adminId = "018f0000-0000-7000-8000-000000000001";
const subjectId = "018f0000-0000-7000-8000-000000000002";
const verificationId = "018f0000-0000-7000-8000-000000000003";
const principal = { userId: adminId, adminSessionId: "session" };

describe("admin verification API", () => {
  let app;
  let auth;
  let repository;
  let settings;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      listQueue: jest.fn().mockResolvedValue([
        {
          id: verificationId,
          userId: subjectId,
          userName: "Seller",
          username: "seller",
          capabilities: ["OWNER"],
          verificationType: "IDENTITY",
          status: "PENDING",
          countryCode: "IN",
          stateCode: "PB",
          cityName: "Pathankot",
          submittedAt: null,
          createdAt: new Date("2026-01-01T00:00:00Z"),
          documents: [{ storageKey: "private" }],
        },
      ]),
      startReview: jest.fn().mockResolvedValue({
        id: verificationId,
        status: "UNDER_REVIEW",
        reviewedAt: null,
      }),
      reject: jest.fn().mockResolvedValue({
        id: verificationId,
        status: "REJECTED",
        reviewedAt: new Date("2026-01-02T00:00:00Z"),
      }),
      approve: jest.fn().mockResolvedValue({
        id: verificationId,
        status: "VERIFIED",
        reviewedAt: new Date("2026-01-02T00:00:00Z"),
      }),
    };
    settings = { NODE_ENV: "test", VERIFICATION_DOCUMENTS_ENABLED: "true" };
    const module = await Test.createTestingModule({
      controllers: [AdminVerificationsController],
      providers: [
        AccessTokenGuard,
        AdminVerificationsService,
        { provide: ConfigService, useValue: { get: (key) => settings[key] } },
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminVerificationsRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  test("requires an admin session and returns only queue fields", async () => {
    await request(app.getHttpServer()).get("/admin/verifications").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: subjectId });
    await request(app.getHttpServer())
      .get("/admin/verifications")
      .set("Cookie", "property_access=owner")
      .expect(403);
    expect(repository.listQueue).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get("/admin/verifications?page=1&pageSize=1")
      .set("Cookie", "property_access=admin")
      .set("X-User-Id", subjectId)
      .expect(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(repository.listQueue).toHaveBeenCalledWith(principal, 1, 1);
    expect(adminVerificationQueueResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body.items[0].documents).toBeUndefined();
    expect(response.body.items[0].location.cityName).toBe("Pathankot");
  });

  test("validates pagination, IDs and rejection reasons", async () => {
    await request(app.getHttpServer())
      .get("/admin/verifications?pageSize=51")
      .set("Cookie", "property_access=admin")
      .expect(400);
    await request(app.getHttpServer())
      .post("/admin/verifications/not-a-uuid/start-review")
      .set("Cookie", "property_access=admin")
      .expect(400);
    await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/reject`)
      .set("Cookie", "property_access=admin")
      .send({ reason: "   " })
      .expect(400);
    expect(repository.listQueue).not.toHaveBeenCalled();
    expect(repository.startReview).not.toHaveBeenCalled();
    expect(repository.reject).not.toHaveBeenCalled();
  });

  test("returns pagination without exposing extra queue records", async () => {
    repository.listQueue.mockImplementation(async () => [
      {
        id: verificationId,
        userId: subjectId,
        userName: "Seller",
        username: "seller",
        capabilities: ["OWNER"],
        verificationType: "IDENTITY",
        status: "PENDING",
        countryCode: null,
        stateCode: null,
        cityName: null,
        submittedAt: null,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
      {
        id: "018f0000-0000-7000-8000-000000000004",
        userId: subjectId,
        userName: null,
        username: null,
        capabilities: [],
        verificationType: "IDENTITY",
        status: "PENDING",
        countryCode: null,
        stateCode: null,
        cityName: null,
        submittedAt: null,
        createdAt: new Date("2026-01-01T00:00:00Z"),
      },
    ]);
    const response = await request(app.getHttpServer())
      .get("/admin/verifications?pageSize=1")
      .set("Cookie", "property_access=admin")
      .expect(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].location).toBeNull();
    expect(response.body.hasMore).toBe(true);
  });

  test("starts review, records the trimmed rejection and keeps approval disabled", async () => {
    const started = await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/start-review`)
      .set("Cookie", "property_access=admin")
      .expect(200);
    expect(adminVerificationDecisionResponseSchema.safeParse(started.body).success).toBe(true);
    expect(repository.startReview).toHaveBeenCalledWith(principal, verificationId);
    const rejected = await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/reject`)
      .set("Cookie", "property_access=admin")
      .send({ reason: "  Please resubmit  " })
      .expect(200);
    expect(adminVerificationDecisionResponseSchema.safeParse(rejected.body).success).toBe(true);
    expect(repository.reject).toHaveBeenCalledWith(principal, verificationId, "Please resubmit");
    await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/approve`)
      .set("Cookie", "property_access=admin")
      .expect(503);
    expect(repository.approve).not.toHaveBeenCalled();
  });

  test("approval requires both gates and a non-production environment", async () => {
    settings.IDENTITY_APPROVAL_ENABLED = "true";
    settings.NODE_ENV = "production";
    await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/approve`)
      .set("Cookie", "property_access=admin")
      .expect(503);
    settings.NODE_ENV = "test";
    settings.VERIFICATION_DOCUMENTS_ENABLED = "false";
    await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/approve`)
      .set("Cookie", "property_access=admin")
      .expect(503);
    expect(repository.approve).not.toHaveBeenCalled();

    settings.VERIFICATION_DOCUMENTS_ENABLED = "true";
    const response = await request(app.getHttpServer())
      .post(`/admin/verifications/${verificationId}/approve`)
      .set("Cookie", "property_access=admin")
      .expect(200);
    expect(repository.approve).toHaveBeenCalledWith(principal, verificationId);
    expect(adminVerificationDecisionResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body.status).toBe("VERIFIED");
  });
});

test("a failed audit is surfaced instead of reporting a successful decision", async () => {
  const auditError = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([
      {
        id: verificationId,
        status: "REJECTED",
        reviewedAt: new Date(),
      },
    ]),
    auditLog: { create: jest.fn().mockRejectedValue(auditError) },
  };
  const repository = new PrismaAdminVerificationsRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.reject(principal, verificationId, "reason")).rejects.toBe(auditError);
});

test("a failed audit is surfaced instead of reporting identity approval", async () => {
  const auditError = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn()
      .mockResolvedValueOnce([{ id: verificationId }])
      .mockResolvedValueOnce([{ id: verificationId, status: "VERIFIED", reviewedAt: new Date() }]),
    auditLog: { create: jest.fn().mockRejectedValue(auditError) },
  };
  const repository = new PrismaAdminVerificationsRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.approve(principal, verificationId)).rejects.toBe(auditError);
});
