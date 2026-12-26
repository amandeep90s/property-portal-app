import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import { goodsDraftInputSchema, goodsDraftPatchSchema } from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { GoodsDraftsController } = await import("@/goods/goods-drafts.controller.js");
const { GoodsDraftsRepository } = await import("@/goods/goods-drafts.repository.js");
const { GoodsController } = await import("@/goods/goods.controller.js");
const { GoodsDiscoveryRepository } = await import("@/goods/goods-discovery.repository.js");
const { SellerGoodsReviewsController } = await import("@/goods/seller-goods-reviews.controller.js");
const { SellerGoodsLifecycleController } = await import("@/goods/seller-goods-lifecycle.controller.js");
const { GoodsLifecycleRepository } = await import("@/goods/goods-lifecycle.repository.js");

const userId = "018f0000-0000-7000-8000-000000000001";
const draftId = "018f0000-0000-7000-8000-000000000002";
const draft = {
  title: "Synthetic car",
  description: "Private draft",
  condition: "Used",
  categoryDetails: { category: "CARS", schemaVersion: 1, attributes: { mileageKm: 100 } },
  offer: { type: "SALE", askingPriceInr: "25000" },
  countryCode: "IN",
  stateCode: "PB",
  cityName: "Pathankot",
};

test("validates category and offer replacements and rejects server-controlled fields", () => {
  expect(goodsDraftInputSchema.safeParse(draft).success).toBe(true);
  expect(goodsDraftInputSchema.safeParse({ ...draft, status: "PUBLISHED" }).success).toBe(false);
  expect(goodsDraftInputSchema.safeParse({ ...draft, sellerUserId: userId }).success).toBe(false);
  expect(goodsDraftPatchSchema.safeParse({}).success).toBe(false);
  expect(goodsDraftPatchSchema.safeParse({ availability: null }).success).toBe(true);
  expect(
    goodsDraftPatchSchema.safeParse({
      categoryDetails: { category: "FURNITURE", schemaVersion: 1, attributes: { mileageKm: 1 } },
    }).success,
  ).toBe(false);
  expect(goodsDraftPatchSchema.safeParse({ offer: { type: "RENT", priceInr: "100" } }).success).toBe(false);
});

test("validates lifecycle actions and uses the authenticated seller", async () => {
  const lifecycle = {
    list: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
    transition: jest.fn().mockResolvedValue({ id: draftId, status: "PAUSED", updatedAt: "2026-12-15T00:00:00.000Z" }),
  };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
    controllers: [SellerGoodsLifecycleController],
    providers: [
      ThrottlerGuard,
      AccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) } },
      { provide: GoodsLifecycleRepository, useValue: lifecycle },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer()).get("/seller/goods/listings").expect(401);
    await request(app.getHttpServer())
      .get("/seller/goods/listings")
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(lifecycle.list).toHaveBeenCalledWith(userId, 1, 20);
    const url = `/seller/goods/listings/${draftId}/lifecycle`;
    await request(app.getHttpServer())
      .post(url)
      .set("Cookie", "property_access=valid")
      .send({ action: "PUBLISH" })
      .expect(400);
    await request(app.getHttpServer())
      .post(url)
      .set("Cookie", "property_access=valid")
      .send({ action: "PAUSE", sellerUserId: "another-user" })
      .expect(400);
    await request(app.getHttpServer())
      .post(url)
      .set("Cookie", "property_access=valid")
      .send({ action: "PAUSE" })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(lifecycle.transition).toHaveBeenCalledTimes(1);
    expect(lifecycle.transition).toHaveBeenCalledWith(userId, draftId, { action: "PAUSE" });
    await request(app.getHttpServer())
      .post(url)
      .set("Cookie", "property_access=valid")
      .send({ action: "RENEW" })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(lifecycle.transition).toHaveBeenCalledWith(userId, draftId, { action: "RENEW" });
  } finally {
    await app.close();
  }
});

test("requires authentication and uses the authenticated seller for draft writes", async () => {
  const repository = {
    create: jest.fn().mockResolvedValue({ id: draftId }),
    update: jest.fn().mockResolvedValue({ id: draftId }),
    remove: jest.fn().mockResolvedValue(undefined),
    submit: jest
      .fn()
      .mockResolvedValue({ id: draftId, status: "PENDING_REVIEW", submittedAt: "2026-12-15T00:00:00.000Z" }),
  };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
    controllers: [GoodsDraftsController],
    providers: [
      ThrottlerGuard,
      AccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) } },
      { provide: GoodsDraftsRepository, useValue: repository },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer()).post("/goods/drafts").send(draft).expect(401);
    await request(app.getHttpServer())
      .post("/goods/drafts")
      .set("Cookie", "property_access=valid")
      .send({ ...draft, sellerUserId: userId })
      .expect(400);
    await request(app.getHttpServer())
      .post("/goods/drafts")
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .send(draft)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(repository.create).toHaveBeenCalledWith(userId, draft);
    await request(app.getHttpServer())
      .patch(`/goods/drafts/${draftId}`)
      .set("Cookie", "property_access=valid")
      .send({ availability: null })
      .expect(200);
    expect(repository.update).toHaveBeenCalledWith(userId, draftId, { availability: null });
    await request(app.getHttpServer())
      .delete(`/goods/drafts/${draftId}`)
      .set("Cookie", "property_access=valid")
      .expect(204);
    expect(repository.remove).toHaveBeenCalledWith(userId, draftId);
    await request(app.getHttpServer())
      .post(`/goods/drafts/${draftId}/submit`)
      .set("Cookie", "property_access=valid")
      .expect(202);
    expect(repository.submit).toHaveBeenCalledWith(userId, draftId);
  } finally {
    await app.close();
  }
});

test("routes the private drafts list before public goods detail", async () => {
  const drafts = { list: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }) };
  const discovery = { getPublic: jest.fn() };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
    controllers: [GoodsDraftsController, GoodsController],
    providers: [
      ThrottlerGuard,
      AccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) } },
      { provide: GoodsDraftsRepository, useValue: drafts },
      { provide: GoodsDiscoveryRepository, useValue: discovery },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer()).get("/goods/drafts").set("Cookie", "property_access=valid").expect(200);
    expect(drafts.list).toHaveBeenCalledWith(userId, 1, 20);
    expect(discovery.getPublic).not.toHaveBeenCalled();
  } finally {
    await app.close();
  }
});

test("requires authentication and scopes goods review operations to the authenticated seller", async () => {
  const drafts = {
    listReviews: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
    returnRejectedToDraft: jest
      .fn()
      .mockResolvedValue({ id: draftId, status: "DRAFT", updatedAt: "2026-12-15T00:00:00.000Z" }),
  };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
    controllers: [SellerGoodsReviewsController],
    providers: [
      ThrottlerGuard,
      AccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) } },
      { provide: GoodsDraftsRepository, useValue: drafts },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer()).get("/seller/goods/reviews").expect(401);
    await request(app.getHttpServer())
      .get("/seller/goods/reviews")
      .set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(drafts.listReviews).toHaveBeenCalledWith(userId, 1, 20);
    await request(app.getHttpServer())
      .post(`/seller/goods/reviews/${draftId}/return-to-draft`)
      .set("Cookie", "property_access=valid")
      .expect(200);
    expect(drafts.returnRejectedToDraft).toHaveBeenCalledWith(userId, draftId);
  } finally {
    await app.close();
  }
});
