import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { verificationListResponseSchema } from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/modules/auth/guards/access-token.guard.js";
import { AuthService } from "@/modules/auth/services/auth.service.js";
import { PrismaVerificationsRepository } from "@/modules/verifications/repositories/prisma-verifications.repository.js";
import { VerificationsController } from "@/modules/verifications/verifications.controller.js";
import { VerificationsService } from "@/modules/verifications/services/verifications.service.js";

const record = {
  id: "verification-1",
  verificationType: "IDENTITY",
  status: "REJECTED",
  submittedAt: new Date("2026-01-01T00:00:00.000Z"),
  reviewedAt: new Date("2026-01-02T00:00:00.000Z"),
  expiresAt: null,
  rejectionReason: "Please submit a clearer document",
  businessType: null,
  registryName: null,
  registryReference: null,
  registryResult: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  documents: [{ storageKey: "private/document" }],
};

describe("own verification history", () => {
  let app;
  let findMany;

  beforeEach(async () => {
    findMany = jest.fn().mockResolvedValue([record, { ...record, id: "verification-2" }]);
    const repository = new PrismaVerificationsRepository({
      client: { userVerification: { findMany } },
    });
    const module = await Test.createTestingModule({
      controllers: [VerificationsController],
      providers: [
        AccessTokenGuard,
        VerificationsService,
        { provide: PrismaVerificationsRepository, useValue: repository },
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId: "user-1" }) },
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  test("requires authentication and scopes results to the principal", async () => {
    await request(app.getHttpServer()).get("/verifications/me").expect(401);
    expect(findMany).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get("/verifications/me?page=1&pageSize=1")
      .set("Cookie", "property_access=valid-access")
      .set("X-User-Id", "another-user")
      .expect(200);

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: 0,
        take: 2,
      }),
    );
    const query = findMany.mock.calls[0][0];
    expect(query.select.documents).toBeUndefined();
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].documents).toBeUndefined();
    expect(response.body.hasMore).toBe(true);
    expect(verificationListResponseSchema.safeParse(response.body).success).toBe(true);
  });

  test("rejects invalid pagination without querying the database", async () => {
    await request(app.getHttpServer())
      .get("/verifications/me?page=0&pageSize=51")
      .set("Cookie", "property_access=valid-access")
      .expect(400);
    expect(findMany).not.toHaveBeenCalled();
  });

  test("passes the requested page to the owned query", async () => {
    findMany.mockResolvedValue([]);
    const response = await request(app.getHttpServer())
      .get("/verifications/me?page=2&pageSize=20")
      .set("Cookie", "property_access=valid-access")
      .expect(200);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 21 }));
    expect(response.body).toEqual({ items: [], page: 2, pageSize: 20, hasMore: false });
  });
});
