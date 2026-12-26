import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { adminGoodsDuplicateDecisionSchema } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { AdminGoodsDuplicatesController } from "@/goods/admin-goods-duplicates.controller.js";
import { GoodsDuplicatesRepository } from "@/goods/goods-duplicates.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const sourceId = "018f0000-0000-7000-8000-000000000002";
const candidateId = "018f0000-0000-7000-8000-000000000003";
const decision = {
  sourceId,
  candidateId,
  sourceUpdatedAt: "2026-12-15T00:00:00.123456Z",
  candidateUpdatedAt: "2026-12-15T00:00:00.654321Z",
  sourceRevision: 1,
  candidateRevision: 2,
  outcome: "SAME_ITEM",
  reason: "Synthetic review",
};

test("validates duplicate decisions without accepting listing status changes", () => {
  expect(adminGoodsDuplicateDecisionSchema.safeParse(decision).success).toBe(true);
  expect(adminGoodsDuplicateDecisionSchema.safeParse({ ...decision, candidateId: sourceId }).success).toBe(false);
  expect(adminGoodsDuplicateDecisionSchema.safeParse({ ...decision, reason: " " }).success).toBe(false);
  expect(adminGoodsDuplicateDecisionSchema.safeParse({ ...decision, status: "REJECTED" }).success).toBe(false);
});

test("requires authentication and sends the authenticated principal to duplicate review", async () => {
  const principal = { userId, adminSessionId: "018f0000-0000-7000-8000-000000000004" };
  const duplicates = {
    list: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
    resolve: jest.fn().mockResolvedValue({ id: sourceId }),
  };
  const module = await Test.createTestingModule({
    controllers: [AdminGoodsDuplicatesController],
    providers: [
      AccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue(principal) } },
      { provide: GoodsDuplicatesRepository, useValue: duplicates },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer()).get("/admin/goods-duplicates").expect(401);
    await request(app.getHttpServer())
      .get("/admin/goods-duplicates")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(duplicates.list).toHaveBeenCalledWith(principal, { page: 1, pageSize: 20 });
    await request(app.getHttpServer())
      .post("/admin/goods-duplicates/resolve")
      .set("Cookie", "property_access=valid")
      .send({ ...decision, status: "REJECTED" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/admin/goods-duplicates/resolve")
      .set("Cookie", "property_access=valid")
      .send(decision)
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(duplicates.resolve).toHaveBeenCalledTimes(1);
    expect(duplicates.resolve).toHaveBeenCalledWith(principal, decision);
  } finally {
    await app.close();
  }
});
