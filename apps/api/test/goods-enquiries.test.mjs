import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import cookieParser from "cookie-parser";
import request from "supertest";

import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { OptionalAccessTokenGuard } from "@/auth/optional-access-token.guard.js";
import { GoodsEnquiriesController } from "@/goods/goods-enquiries.controller.js";
import { GoodsEnquiriesRepository } from "@/goods/goods-enquiries.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const goodsId = "018f0000-0000-7000-8000-000000000002";
const enquiryId = "018f0000-0000-7000-8000-000000000003";
const input = {
  customerName: "Customer",
  customerPhone: "+919876543210",
  consent: true,
  consentNoticeVersion: "goods-v1",
};

test("validates consent, supports guests, and protects seller operations", async () => {
  const enquiries = {
    create: jest
      .fn()
      .mockResolvedValue({
        id: enquiryId,
        contactRevealedAt: "2026-12-15T00:00:00.000Z",
        seller: { name: "Seller", phone: "+919876543211" },
      }),
    listForSeller: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, hasMore: false }),
    updateStatus: jest
      .fn()
      .mockResolvedValue({ id: enquiryId, status: "CONTACTED", updatedAt: "2026-12-15T00:00:00.000Z" }),
  };
  const module = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
    controllers: [GoodsEnquiriesController],
    providers: [
      ThrottlerGuard,
      AccessTokenGuard,
      OptionalAccessTokenGuard,
      { provide: AuthService, useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) } },
      { provide: GoodsEnquiriesRepository, useValue: enquiries },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  await app.init();
  try {
    await request(app.getHttpServer())
      .post(`/goods/${goodsId}/enquiries`)
      .send({ ...input, consent: false })
      .expect(400);
    expect(enquiries.create).not.toHaveBeenCalled();
    const guest = await request(app.getHttpServer())
      .post(`/goods/${goodsId}/enquiries`)
      .send(input)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(guest.body.seller).toEqual({ name: "Seller", phone: "+919876543211" });
    expect(enquiries.create).toHaveBeenLastCalledWith(goodsId, { ...input, marketingOptIn: false }, undefined);
    await request(app.getHttpServer())
      .post(`/goods/${goodsId}/enquiries`)
      .set("Cookie", "property_access=valid")
      .send(input)
      .expect(201);
    expect(enquiries.create).toHaveBeenLastCalledWith(goodsId, { ...input, marketingOptIn: false }, userId);
    await request(app.getHttpServer()).get("/seller/goods-enquiries").expect(401);
    await request(app.getHttpServer())
      .get("/seller/goods-enquiries")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(enquiries.listForSeller).toHaveBeenCalledWith(userId, { page: 1, pageSize: 20 });
    await request(app.getHttpServer())
      .patch(`/seller/goods-enquiries/${enquiryId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "VIEWING_ARRANGED" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/seller/goods-enquiries/${enquiryId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "CONTACTED" })
      .expect(200);
    expect(enquiries.updateStatus).toHaveBeenCalledWith(userId, enquiryId, { status: "CONTACTED" });
  } finally {
    await app.close();
  }
});
