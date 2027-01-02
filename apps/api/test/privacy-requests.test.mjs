import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { adminPrivacyRequestListResponseSchema, privacyRequestListResponseSchema } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { AdminPrivacyRequestsController, PrivacyRequestsController } from "@/privacy/privacy-requests.controller.js";
import { PrivacyRequestsRepository } from "@/privacy/privacy-requests.repository.js";
import { PrivacyRequestsService } from "@/privacy/privacy-requests.service.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const requestId = "018f0000-0000-7000-8000-000000000002";
const principal = {
  userId,
  adminSessionId: "018f0000-0000-7000-8000-000000000003",
};
const createdAt = new Date("2026-01-01T00:00:00Z");
const privacyRequest = {
  id: requestId,
  requestType: "DELETION",
  details: null,
  status: "OPEN",
  statusReason: null,
  createdAt,
  resolvedAt: null,
};

describe("privacy request API", () => {
  let app;
  let auth;
  let repository;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      create: jest.fn().mockResolvedValue(privacyRequest),
      listMine: jest.fn().mockResolvedValue([privacyRequest]),
      listAdmin: jest.fn().mockResolvedValue([{ ...privacyRequest, userId }]),
      changeStatus: jest.fn().mockResolvedValue({
        id: requestId,
        status: "COMPLETED",
        resolvedAt: createdAt,
      }),
    };
    const module = await Test.createTestingModule({
      controllers: [PrivacyRequestsController, AdminPrivacyRequestsController],
      providers: [
        AccessTokenGuard,
        PrivacyRequestsService,
        { provide: AuthService, useValue: auth },
        { provide: PrivacyRequestsRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and scopes submissions and reads to the authenticated user", async () => {
    await request(app.getHttpServer()).post("/privacy-requests").send({ requestType: "DELETION" }).expect(401);
    await request(app.getHttpServer())
      .post("/privacy-requests")
      .set("Cookie", "property_access=user")
      .send({ requestType: "UNKNOWN" })
      .expect(400);

    await request(app.getHttpServer())
      .post("/privacy-requests")
      .set("Cookie", "property_access=user")
      .set("X-User-Id", "018f0000-0000-7000-8000-000000000099")
      .send({ requestType: "DELETION" })
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(repository.create).toHaveBeenCalledWith(userId, { requestType: "DELETION" });

    await request(app.getHttpServer())
      .get("/privacy-requests/me?pageSize=51")
      .set("Cookie", "property_access=user")
      .expect(400);
    const response = await request(app.getHttpServer())
      .get("/privacy-requests/me")
      .set("Cookie", "property_access=user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(privacyRequestListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(repository.listMine).toHaveBeenCalledWith(userId, { page: 1, pageSize: 20 });
  });

  test("requires an admin session and validates the support queue and transitions", async () => {
    await request(app.getHttpServer()).get("/admin/privacy-requests").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId });
    await request(app.getHttpServer()).get("/admin/privacy-requests").set("Cookie", "property_access=user").expect(403);
    await request(app.getHttpServer())
      .get("/admin/privacy-requests?status=INVALID")
      .set("Cookie", "property_access=admin")
      .expect(400);

    const response = await request(app.getHttpServer())
      .get("/admin/privacy-requests?status=OPEN")
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminPrivacyRequestListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(repository.listAdmin).toHaveBeenCalledWith(principal, {
      page: 1,
      pageSize: 20,
      status: "OPEN",
    });

    await request(app.getHttpServer())
      .patch(`/admin/privacy-requests/${requestId}`)
      .set("Cookie", "property_access=admin")
      .send({ status: "OPEN", reason: "invalid" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/privacy-requests/${requestId}`)
      .set("Cookie", "property_access=admin")
      .send({ status: "REJECTED", reason: " " })
      .expect(400);
    await request(app.getHttpServer())
      .patch("/admin/privacy-requests/not-a-uuid")
      .set("Cookie", "property_access=admin")
      .send({ status: "COMPLETED", reason: "handled" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/privacy-requests/${requestId}`)
      .set("Cookie", "property_access=admin")
      .send({ status: "COMPLETED", reason: "  handled  " })
      .expect(200);
    expect(repository.changeStatus).toHaveBeenCalledWith(principal, requestId, {
      status: "COMPLETED",
      reason: "handled",
    });
  });
});

test("privacy request submission fails if its audit record fails", async () => {
  const error = new Error("audit unavailable");
  const transaction = {
    privacyRequest: { create: jest.fn().mockResolvedValue(privacyRequest) },
    auditLog: { create: jest.fn().mockRejectedValue(error) },
  };
  const repository = new PrivacyRequestsRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.create(userId, { requestType: "DELETION" })).rejects.toBe(error);
});

test("admin queue requires global USER_SUPPORT authorization", async () => {
  const transaction = { $queryRaw: jest.fn().mockResolvedValue([{ authorized: false }]) };
  const repository = new PrivacyRequestsRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.listAdmin(principal, { page: 1, pageSize: 20 })).rejects.toMatchObject({ status: 403 });
});
