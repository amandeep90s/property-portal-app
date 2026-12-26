import "reflect-metadata";

import { Test } from "@nestjs/testing";
import request from "supertest";

import {
  goodsCategoryDetailsSchema,
  goodsCategoryListResponseSchema,
  goodsCategorySchema,
  goodsOfferSchema,
  goodsPublicListQuerySchema,
} from "@repo/contracts";

const { GoodsController } = await import("@/goods/goods.controller.js");
const { ApiSuccessInterceptor } = await import("@/common/interceptors/api-success.interceptor.js");

test("serves the supported versioned category catalog", async () => {
  const module = await Test.createTestingModule({
    controllers: [GoodsController],
    providers: [
      {
        provide: (await import("@/goods/goods-discovery.repository.js")).GoodsDiscoveryRepository,
        useValue: {
          listPublic: async () => ({ items: [], page: 1, pageSize: 20, hasMore: false }),
          getPublic: async () => null,
        },
      },
    ],
  }).compile();
  const app = module.createNestApplication();
  app.use((req, _res, next) => {
    req.id = "01953d32-62b9-7a52-97df-d76a72b6c0d2";
    next();
  });
  app.setGlobalPrefix("api/v1");
  app.useGlobalInterceptors(new ApiSuccessInterceptor());
  await app.init();
  try {
    const response = await request(app.getHttpServer()).get("/api/v1/goods/categories").expect(200);
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(goodsCategoryListResponseSchema.safeParse(response.body.data).success).toBe(true);
    expect(response.body.data).toEqual(
      ["CARS", "MOTORCYCLES_SCOOTERS", "TRACTORS", "FURNITURE", "APPLIANCES", "ELECTRONICS", "TOOLS"].map((code) => ({
        code,
        schemaVersion: 1,
      })),
    );
  } finally {
    await app.close();
  }
});

test("validates optional versioned attributes against their category", () => {
  for (const category of goodsCategorySchema.options) {
    expect(goodsCategoryDetailsSchema.safeParse({ category, schemaVersion: 1, attributes: {} }).success).toBe(true);
  }
  const vehicle = { category: "CARS", schemaVersion: 1, attributes: { make: "Example", mileageKm: 12000 } };
  expect(goodsCategoryDetailsSchema.safeParse(vehicle).success).toBe(true);
  expect(
    goodsCategoryDetailsSchema.safeParse({
      category: "APPLIANCES",
      schemaVersion: 1,
      attributes: { brand: "Example", workingCondition: "Working" },
    }).success,
  ).toBe(true);
  expect(
    goodsCategoryDetailsSchema.safeParse({
      category: "FURNITURE",
      schemaVersion: 1,
      attributes: { dimensions: "100 x 50 cm" },
    }).success,
  ).toBe(true);
  expect(goodsCategoryDetailsSchema.safeParse({ ...vehicle, schemaVersion: 2 }).success).toBe(false);
  expect(
    goodsCategoryDetailsSchema.safeParse({ ...vehicle, attributes: { registrationNumber: "private" } }).success,
  ).toBe(false);
  expect(
    goodsCategoryDetailsSchema.safeParse({
      category: "FURNITURE",
      schemaVersion: 1,
      attributes: { mileageKm: 12000 },
    }).success,
  ).toBe(false);
  expect(
    goodsCategoryDetailsSchema.safeParse({
      ...vehicle,
      attributes: { mileageKm: -1 },
    }).success,
  ).toBe(false);
});

test("distinguishes sale asking prices from rental rates and optional deposits", () => {
  expect(goodsOfferSchema.safeParse({ type: "SALE", askingPriceInr: "25000" }).success).toBe(true);
  expect(goodsOfferSchema.safeParse({ type: "RENT", priceInr: "1000", period: "DAY" }).success).toBe(true);
  expect(
    goodsOfferSchema.safeParse({
      type: "RENT",
      priceInr: "1000",
      period: "MONTH",
      depositInr: "5000",
    }).success,
  ).toBe(true);
  expect(goodsOfferSchema.safeParse({ type: "RENT", priceInr: "1000" }).success).toBe(false);
  expect(
    goodsOfferSchema.safeParse({
      type: "SALE",
      askingPriceInr: "25000",
      depositInr: "5000",
    }).success,
  ).toBe(false);
  expect(goodsOfferSchema.safeParse({ type: "SALE", askingPriceInr: "1.5" }).success).toBe(false);
});

test("validates public goods discovery filters", () => {
  expect(goodsPublicListQuerySchema.parse({ q: "  compact car  " }).q).toBe("compact car");
  expect(goodsPublicListQuerySchema.safeParse({ q: "x".repeat(120) }).success).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ q: "x".repeat(121) }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ q: " " }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ q: ["car", "tools"] }).success).toBe(false);
  expect(
    goodsPublicListQuerySchema.safeParse({
      category: "CARS",
      offerType: "SALE",
      stateCode: "pb",
      cityName: "Pathankot",
      minPriceInr: "10000",
      maxPriceInr: "500000",
      sort: "PRICE_ASC",
    }).success,
  ).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ offerType: "LEASE" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ minPriceInr: "-1" }).success).toBe(false);
  expect(
    goodsPublicListQuerySchema.safeParse({
      category: "CARS",
      makeOrBrand: " Example ",
      minYear: "2000",
      maxYear: "2020",
      minPriceInr: "0",
      maxPriceInr: "9223372036854775807",
    }).success,
  ).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ minPriceInr: "9223372036854775807", maxPriceInr: "9" }).success).toBe(
    false,
  );
  expect(goodsPublicListQuerySchema.safeParse({ minYear: "2020", maxYear: "2019" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ minYear: "1885" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ category: "TOOLS", minYear: "2000" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ makeOrBrand: " " }).success).toBe(false);
  expect(goodsPublicListQuerySchema.parse({ category: "CARS", maxMileageKm: "0" }).maxMileageKm).toBe(0);
  expect(goodsPublicListQuerySchema.parse({ maxMileageKm: 12000 }).maxMileageKm).toBe(12000);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: "9007199254740991" }).success).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: "9007199254740992" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: "-1" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: "" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: "1.5" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: null }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ maxMileageKm: true }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ category: "TOOLS", maxMileageKm: "10" }).success).toBe(false);
  expect(
    goodsPublicListQuerySchema.parse({
      condition: "  Used  ",
      model: "  Hatchback ",
      powerType: " Petrol ",
    }),
  ).toMatchObject({
    condition: "Used",
    model: "Hatchback",
    powerType: "Petrol",
  });
  for (const field of ["condition", "model", "powerType"]) {
    expect(goodsPublicListQuerySchema.safeParse({ [field]: " " }).success).toBe(false);
    expect(goodsPublicListQuerySchema.safeParse({ [field]: "x".repeat(121) }).success).toBe(false);
  }
  expect(
    goodsPublicListQuerySchema.safeParse({
      category: "CARS",
      condition: "Used",
      model: "Hatchback",
      powerType: "Petrol",
      minYear: "2020",
      maxMileageKm: "1000",
    }).success,
  ).toBe(true);
  expect(
    goodsPublicListQuerySchema.safeParse({
      category: "MOTORCYCLES_SCOOTERS",
      powerType: "Petrol",
    }).success,
  ).toBe(true);
  expect(
    goodsPublicListQuerySchema.safeParse({
      category: "TRACTORS",
      model: "Compact",
    }).success,
  ).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ category: "TOOLS", model: "Cordless" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ category: "FURNITURE", powerType: "Electric" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ dimensions: "100 x 50 cm" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ workingCondition: "Working" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.parse({ rentalPeriod: "DAY" }).rentalPeriod).toBe("DAY");
  expect(goodsPublicListQuerySchema.safeParse({ offerType: "RENT", rentalPeriod: "WEEK" }).success).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ rentalPeriod: "MONTH" }).success).toBe(true);
  expect(goodsPublicListQuerySchema.safeParse({ offerType: "SALE", rentalPeriod: "DAY" }).success).toBe(false);
  expect(goodsPublicListQuerySchema.safeParse({ rentalPeriod: "YEAR" }).success).toBe(false);
});
