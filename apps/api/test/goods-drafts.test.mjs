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
  expect(goodsDraftPatchSchema.safeParse({
    categoryDetails: { category: "FURNITURE", schemaVersion: 1, attributes: { mileageKm: 1 } },
  }).success).toBe(false);
  expect(goodsDraftPatchSchema.safeParse({ offer: { type: "RENT", priceInr: "100" } }).success).toBe(false);
});

test("requires authentication and uses the authenticated seller for draft writes", async () => {
  const repository = {
    create: jest.fn().mockResolvedValue({ id: draftId }),
    update: jest.fn().mockResolvedValue({ id: draftId }),
    remove: jest.fn().mockResolvedValue(undefined),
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
    await request(app.getHttpServer()).post("/goods/drafts").set("Cookie", "property_access=valid")
      .send({ ...draft, sellerUserId: userId }).expect(400);
    await request(app.getHttpServer()).post("/goods/drafts").set("Cookie", "property_access=valid")
      .set("X-User-Id", "another-user").send(draft).expect("Cache-Control", "no-store").expect(201);
    expect(repository.create).toHaveBeenCalledWith(userId, draft);
    await request(app.getHttpServer()).patch(`/goods/drafts/${draftId}`).set("Cookie", "property_access=valid")
      .send({ availability: null }).expect(200);
    expect(repository.update).toHaveBeenCalledWith(userId, draftId, { availability: null });
    await request(app.getHttpServer()).delete(`/goods/drafts/${draftId}`).set("Cookie", "property_access=valid")
      .expect(204);
    expect(repository.remove).toHaveBeenCalledWith(userId, draftId);
  } finally {
    await app.close();
  }
});
