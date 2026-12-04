import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { adminAccessResponseSchema } from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AdminAccessController } from "@/modules/admin/admin-access.controller.js";
import { AdminAccessService } from "@/modules/admin/services/admin-access.service.js";
import { PrismaAdminAccessRepository } from "@/modules/admin/repositories/prisma-admin-access.repository.js";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { AuthService } from "@/modules/auth/services/auth.service.js";

describe("admin access HTTP boundary", () => {
  let app;
  let auth;
  let repository;

  beforeEach(async () => {
    auth = {
      verifyAccessToken: jest.fn().mockResolvedValue({
        userId: "admin-1",
        adminSessionId: "session-1",
      }),
    };
    repository = {
      findActiveGrants: jest.fn().mockResolvedValue([
        {
          permission: "SELLER_VERIFICATION",
          scopeType: "CITY",
          countryCode: "IN",
          stateCode: "PB",
          cityName: "Pathankot",
          expiresAt: new Date("2030-01-01T00:00:00Z"),
        },
      ]),
    };
    const module = await Test.createTestingModule({
      controllers: [AdminAccessController],
      providers: [
        AccessTokenGuard,
        AdminAccessService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminAccessRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  test("requires an admin MFA session and returns only its grants", async () => {
    await request(app.getHttpServer()).get("/admin/access/me").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: "owner-1" });
    await request(app.getHttpServer())
      .get("/admin/access/me")
      .set("Cookie", "property_access=owner")
      .expect(403);
    expect(repository.findActiveGrants).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get("/admin/access/me")
      .set("Cookie", "property_access=admin")
      .set("X-User-Id", "another-user")
      .expect(200);
    expect(repository.findActiveGrants).toHaveBeenCalledWith({
      userId: "admin-1",
      adminSessionId: "session-1",
    });
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(adminAccessResponseSchema.parse(response.body)).toEqual({
      grants: [
        {
          permission: "SELLER_VERIFICATION",
          scopeType: "CITY",
          countryCode: "IN",
          stateCode: "PB",
          cityName: "Pathankot",
          expiresAt: "2030-01-01T00:00:00.000Z",
        },
      ],
    });
  });

  test("distinguishes no grants from a session revoked before the database query", async () => {
    repository.findActiveGrants.mockResolvedValueOnce([
      {
        permission: null,
        scopeType: null,
        countryCode: null,
        stateCode: null,
        cityName: null,
        expiresAt: null,
      },
    ]);
    const empty = await request(app.getHttpServer())
      .get("/admin/access/me")
      .set("Cookie", "property_access=admin")
      .expect(200);
    expect(empty.body).toEqual({ grants: [] });
    repository.findActiveGrants.mockResolvedValueOnce([]);
    await request(app.getHttpServer())
      .get("/admin/access/me")
      .set("Cookie", "property_access=admin")
      .expect(401);
  });
});
