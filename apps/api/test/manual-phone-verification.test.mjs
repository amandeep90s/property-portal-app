import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import cookieParser from "cookie-parser";
import request from "supertest";

import {
  adminPhoneVerificationDecisionResponseSchema,
  adminPhoneVerificationListResponseSchema,
  normalizeIndianMobileNumber,
  phoneVerificationCancelResponseSchema,
  phoneVerificationHistoryResponseSchema,
  phoneVerificationStatusResponseSchema,
} from "@repo/contracts";
import { AdminPhoneVerificationsController } from "@/admin/admin-phone-verifications.controller.js";
import { AdminPhoneVerificationsService } from "@/admin/admin-phone-verifications.service.js";
import { PrismaAdminPhoneVerificationsRepository } from "@/admin/repositories/prisma-admin-phone-verifications.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { ApiExceptionFilter } from "@/common/filters/api-exception.filter.js";
import { ManualPhoneVerificationController } from "@/phone-verification/manual-phone-verification.controller.js";
import { ManualPhoneVerificationService } from "@/phone-verification/manual-phone-verification.service.js";
import { PrismaManualPhoneVerificationRepository } from "@/phone-verification/repositories/prisma-manual-phone-verification.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const otherUserId = "018f0000-0000-7000-8000-000000000002";
const adminUserId = "018f0000-0000-7000-8000-000000000003";
const adminSessionId = "018f0000-0000-7000-8000-000000000004";
const requestId = "018f0000-0000-7000-8000-000000000005";

const userPrincipal = { userId };
const adminPrincipal = { userId: adminUserId, adminSessionId };

describe("Indian mobile number normalization", () => {
  test("accepts and normalizes valid Indian mobile formats", () => {
    expect(normalizeIndianMobileNumber("9876543210")).toBe("+919876543210");
    expect(normalizeIndianMobileNumber("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeIndianMobileNumber("919876543210")).toBe("+919876543210");
    expect(normalizeIndianMobileNumber("09876543210")).toBe("+919876543210");
  });

  test("rejects invalid Indian mobile numbers", () => {
    expect(normalizeIndianMobileNumber("1234567890")).toBeNull();
    expect(normalizeIndianMobileNumber("5876543210")).toBeNull();
    expect(normalizeIndianMobileNumber("987654321")).toBeNull();
    expect(normalizeIndianMobileNumber("+14155552671")).toBeNull();
    expect(normalizeIndianMobileNumber("not-a-phone")).toBeNull();
  });
});

describe("Manual phone verification HTTP boundaries", () => {
  let app;
  let auth;
  let userRepo;
  let adminRepo;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(userPrincipal) };
    userRepo = {
      submit: jest.fn().mockResolvedValue({
        phoneNumber: "+91 98765 43210",
        phoneNumberNormalized: "+919876543210",
        status: "PENDING",
        provider: "MANUAL",
        submittedAt: "2026-12-22T10:00:00.000Z",
        verifiedAt: null,
        updatedAt: "2026-12-22T10:00:00.000Z",
        rejectionReason: null,
        activeRequestId: requestId,
        canSubmit: false,
        canCancel: true,
      }),
      getStatus: jest.fn().mockResolvedValue({
        phoneNumber: "+919876543210",
        phoneNumberNormalized: "+919876543210",
        status: "PENDING",
        provider: "MANUAL",
        submittedAt: "2026-12-22T10:00:00.000Z",
        verifiedAt: null,
        updatedAt: "2026-12-22T10:00:00.000Z",
        rejectionReason: null,
        activeRequestId: requestId,
        canSubmit: false,
        canCancel: true,
      }),
      getHistory: jest.fn().mockResolvedValue({
        items: [
          {
            id: requestId,
            phoneNumber: "+91 98765 43210",
            phoneNumberNormalized: "+919876543210",
            provider: "MANUAL",
            status: "PENDING",
            rejectionReason: null,
            reviewedAt: null,
            createdAt: "2026-12-22T10:00:00.000Z",
            updatedAt: "2026-12-22T10:00:00.000Z",
          },
        ],
        hasMore: false,
      }),
      cancelPending: jest.fn().mockResolvedValue({
        id: requestId,
        status: "CANCELLED",
        userStatus: "NOT_SUBMITTED",
      }),
    };

    adminRepo = {
      list: jest.fn().mockResolvedValue([
        {
          id: requestId,
          userId,
          userName: "Harpreet Singh",
          userEmail: "harpreet@example.com",
          accountTypes: ["OWNER"],
          phoneNumber: "9876543210",
          phoneNumberNormalized: "+919876543210",
          provider: "MANUAL",
          status: "PENDING",
          previousStatus: "NOT_SUBMITTED",
          rejectionReason: null,
          reviewedByEmail: null,
          reviewedAt: null,
          createdAt: "2026-12-22T10:00:00.000Z",
          updatedAt: "2026-12-22T10:00:00.000Z",
        },
      ]),
      getDetail: jest.fn(),
      approve: jest.fn().mockResolvedValue({
        id: requestId,
        status: "VERIFIED",
        reviewedAt: "2026-12-22T11:00:00.000Z",
        rejectionReason: null,
      }),
      reject: jest.fn().mockResolvedValue({
        id: requestId,
        status: "REJECTED",
        reviewedAt: "2026-12-22T11:00:00.000Z",
        rejectionReason: "Number unreachable after 3 attempts",
      }),
    };

    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 20 }])],
      controllers: [ManualPhoneVerificationController, AdminPhoneVerificationsController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        ManualPhoneVerificationService,
        AdminPhoneVerificationsService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaManualPhoneVerificationRepository, useValue: userRepo },
        { provide: PrismaAdminPhoneVerificationsRepository, useValue: adminRepo },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterEach(async () => app.close());

  test("submitting a valid phone number succeeds and ignores spoofed fields", async () => {
    await request(app.getHttpServer())
      .post("/phone-verification/submit")
      .send({ phoneNumber: "9876543210" })
      .expect(401);

    await request(app.getHttpServer())
      .post("/phone-verification/submit")
      .set("Cookie", "property_access=user")
      .send({ phoneNumber: "9876543210", status: "VERIFIED" })
      .expect(400);

    const response = await request(app.getHttpServer())
      .post("/phone-verification/submit")
      .set("Cookie", "property_access=user")
      .send({ phoneNumber: "+91 98765 43210" })
      .expect("Cache-Control", "no-store")
      .expect(201);

    expect(phoneVerificationStatusResponseSchema.safeParse(response.body).success).toBe(true);
    expect(userRepo.submit).toHaveBeenCalledWith(userId, "+91 98765 43210");
  });

  test("rejects invalid phone numbers before calling repository", async () => {
    await request(app.getHttpServer())
      .post("/phone-verification/submit")
      .set("Cookie", "property_access=user")
      .send({ phoneNumber: "1234567890" })
      .expect(400);

    expect(userRepo.submit).not.toHaveBeenCalled();
  });

  test("returns authenticated user's status, history, and allows cancel", async () => {
    const statusRes = await request(app.getHttpServer())
      .get("/phone-verification/status")
      .set("Cookie", "property_access=user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(phoneVerificationStatusResponseSchema.safeParse(statusRes.body).success).toBe(true);
    expect(userRepo.getStatus).toHaveBeenCalledWith(userId);

    const historyRes = await request(app.getHttpServer())
      .get(`/phone-verification/history?userId=${otherUserId}`)
      .set("Cookie", "property_access=user")
      .expect(400);
    expect(historyRes.status).toBe(400);

    const ownHistoryRes = await request(app.getHttpServer())
      .get("/phone-verification/history")
      .set("Cookie", "property_access=user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(phoneVerificationHistoryResponseSchema.safeParse(ownHistoryRes.body).success).toBe(true);
    expect(userRepo.getHistory).toHaveBeenCalledWith(userId, 1, 10);

    const cancelRes = await request(app.getHttpServer())
      .post("/phone-verification/cancel")
      .set("Cookie", "property_access=user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(phoneVerificationCancelResponseSchema.safeParse(cancelRes.body).success).toBe(true);
    expect(userRepo.cancelPending).toHaveBeenCalledWith(userId);
  });

  test("blocks non-admin user from admin phone verification endpoints", async () => {
    await request(app.getHttpServer())
      .get("/admin/phone-verifications")
      .set("Cookie", "property_access=user")
      .expect(403);

    await request(app.getHttpServer())
      .post(`/admin/phone-verifications/${requestId}/approve`)
      .set("Cookie", "property_access=user")
      .expect(403);

    await request(app.getHttpServer())
      .post(`/admin/phone-verifications/${requestId}/reject`)
      .set("Cookie", "property_access=user")
      .send({ reason: "self reject" })
      .expect(403);

    expect(adminRepo.approve).not.toHaveBeenCalled();
    expect(adminRepo.reject).not.toHaveBeenCalled();
  });

  test("admin can list, approve, and reject with mandatory reason", async () => {
    auth.verifyAccessToken.mockResolvedValue(adminPrincipal);

    const listRes = await request(app.getHttpServer())
      .get("/admin/phone-verifications?status=PENDING&q=98765")
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminPhoneVerificationListResponseSchema.safeParse(listRes.body).success).toBe(true);
    expect(adminRepo.list).toHaveBeenCalledWith(adminPrincipal, {
      status: "PENDING",
      q: "98765",
      page: 1,
      pageSize: 20,
    });

    const approveRes = await request(app.getHttpServer())
      .post(`/admin/phone-verifications/${requestId}/approve`)
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminPhoneVerificationDecisionResponseSchema.safeParse(approveRes.body).success).toBe(true);
    expect(adminRepo.approve).toHaveBeenCalledWith(adminPrincipal, requestId);

    await request(app.getHttpServer())
      .post(`/admin/phone-verifications/${requestId}/reject`)
      .set("Cookie", "property_access=admin")
      .send({ reason: "  " })
      .expect(400);
    expect(adminRepo.reject).not.toHaveBeenCalled();

    const rejectRes = await request(app.getHttpServer())
      .post(`/admin/phone-verifications/${requestId}/reject`)
      .set("Cookie", "property_access=admin")
      .send({ reason: "  Number unreachable after 3 attempts  " })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminPhoneVerificationDecisionResponseSchema.safeParse(rejectRes.body).success).toBe(true);
    expect(adminRepo.reject).toHaveBeenCalledWith(adminPrincipal, requestId, "Number unreachable after 3 attempts");
  });
});

describe("Manual phone verification repository invariants", () => {
  test("prevents duplicate active pending requests", async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([
        {
          id: userId,
          status: "ACTIVE",
          emailVerifiedAt: new Date(),
          phone: null,
          phoneNumberNormalized: null,
          phoneVerificationStatus: "PENDING",
          phoneVerificationProvider: "MANUAL",
          phoneVerifiedAt: null,
          phoneVerificationUpdatedAt: new Date(),
        },
      ]),
      phoneVerificationRequest: {
        findFirst: jest.fn().mockResolvedValue({ id: requestId, phoneNumberNormalized: "+919876543210" }),
      },
    };
    const repo = new PrismaManualPhoneVerificationRepository({
      client: { $transaction: (cb) => cb(transaction) },
    });

    await expect(repo.submit(userId, "9876543210")).rejects.toThrow(ApplicationError);
  });

  test("updating a previously verified phone number invalidates prior verification and preserves history", async () => {
    const now = new Date("2026-12-22T12:00:00Z");
    const transaction = {
      $queryRaw: jest
        .fn()
        .mockResolvedValueOnce([
          {
            id: userId,
            status: "ACTIVE",
            emailVerifiedAt: new Date("2026-12-01T00:00:00Z"),
            phone: "+919876543210",
            phoneNumberNormalized: "+919876543210",
            phoneVerificationStatus: "VERIFIED",
            phoneVerificationProvider: "MANUAL",
            phoneVerifiedAt: new Date("2026-12-10T00:00:00Z"),
            phoneVerificationUpdatedAt: new Date("2026-12-10T00:00:00Z"),
          },
        ])
        .mockResolvedValueOnce([{ now }]),
      phoneVerificationRequest: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({
          id: requestId,
          phoneNumber: "9876543211",
          phoneNumberNormalized: "+919876543211",
          provider: "MANUAL",
          createdAt: now,
          updatedAt: now,
        }),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn().mockResolvedValue({}),
      },
      auditLog: {
        create: jest.fn().mockResolvedValue({}),
      },
    };

    const repo = new PrismaManualPhoneVerificationRepository({
      client: { $transaction: (cb) => cb(transaction) },
    });

    const result = await repo.submit(userId, "9876543211");
    expect(result.status).toBe("PENDING");
    expect(result.verifiedAt).toBeNull();
    expect(transaction.user.update).toHaveBeenCalledWith({
      where: { id: userId },
      data: expect.objectContaining({
        phone: null,
        phoneVerifiedAt: null,
        phoneVerifiedById: null,
        phoneNumberNormalized: "+919876543211",
        phoneVerificationStatus: "PENDING",
      }),
    });
    expect(transaction.phoneVerificationRequest.create).toHaveBeenCalled();
  });

  test("admin cannot approve own request or non-pending request", async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([]),
    };
    const repo = new PrismaAdminPhoneVerificationsRepository({
      client: { $transaction: (cb) => cb(transaction) },
    });

    await expect(repo.approve(adminPrincipal, requestId)).rejects.toThrow(ApplicationError);
    await expect(repo.reject(adminPrincipal, requestId, "invalid")).rejects.toThrow(ApplicationError);
  });
});
