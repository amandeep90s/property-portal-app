import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { adminUserListResponseSchema } from "@repo/contracts";
import { AdminUsersController } from "@/admin/admin-users.controller.js";
import { AdminUsersService } from "@/admin/admin-users.service.js";
import { PrismaAdminUsersRepository } from "@/admin/repositories/prisma-admin-users.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const principal = {
  userId: "018f0000-0000-7000-8000-000000000001",
  adminSessionId: "018f0000-0000-7000-8000-000000000002",
};
const userId = "018f0000-0000-7000-8000-000000000003";

describe("admin user API", () => {
  let app;
  let auth;
  let repository;
  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      list: jest.fn().mockResolvedValue([
        {
          id: userId,
          email: null,
          status: "ACTIVE",
          canChangeStatus: true,
          username: null,
          createdAt: new Date("2026-01-01T00:00:00Z"),
        },
      ]),
      changeStatus: jest.fn().mockResolvedValue({ id: userId, status: "SUSPENDED" }),
    };
    const module = await Test.createTestingModule({
      controllers: [AdminUsersController],
      providers: [
        AccessTokenGuard,
        AdminUsersService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminUsersRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });
  afterEach(async () => app.close());

  test("requires an admin session and bounds user listing", async () => {
    await request(app.getHttpServer()).get("/admin/users").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId });
    await request(app.getHttpServer()).get("/admin/users").set("Cookie", "property_access=owner").expect(403);
    await request(app.getHttpServer())
      .get("/admin/users?pageSize=51")
      .set("Cookie", "property_access=admin")
      .expect(400);
    const response = await request(app.getHttpServer())
      .get("/admin/users")
      .set("Cookie", "property_access=admin")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(adminUserListResponseSchema.safeParse(response.body).success).toBe(true);
    expect(repository.list).toHaveBeenCalledWith(principal, { page: 1, pageSize: 20 });
  });

  test("validates status changes and passes only the authenticated actor", async () => {
    await request(app.getHttpServer())
      .patch(`/admin/users/${userId}/status`)
      .set("Cookie", "property_access=admin")
      .send({ status: "DELETED", reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/users/${userId}/status`)
      .set("Cookie", "property_access=admin")
      .send({ status: "SUSPENDED", reason: " " })
      .expect(400);
    await request(app.getHttpServer())
      .patch("/admin/users/not-a-uuid/status")
      .set("Cookie", "property_access=admin")
      .send({ status: "SUSPENDED", reason: "test" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/users/${userId}/status`)
      .set("Cookie", "property_access=admin")
      .set("X-User-Id", userId)
      .send({ status: "SUSPENDED", reason: "  test  " })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(repository.changeStatus).toHaveBeenCalledWith(principal, userId, {
      status: "SUSPENDED",
      reason: "test",
    });
  });
});

test("surfaces status audit failures", async () => {
  const error = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: userId, status: "SUSPENDED" }]),
    refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    auditLog: { create: jest.fn().mockRejectedValue(error) },
  };
  const repository = new PrismaAdminUsersRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" })).rejects.toBe(error);
});
