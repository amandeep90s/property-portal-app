import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import {
  adminLocalityCreateSchema,
  adminLocalityListResponseSchema,
  adminPropertyTypeCreateSchema,
} from "@repo/contracts";
import { AdminCatalogController } from "@/admin/admin-catalog.controller.js";
import { AdminCatalogService } from "@/admin/admin-catalog.service.js";
import { PrismaAdminCatalogRepository } from "@/admin/repositories/prisma-admin-catalog.repository.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";

const principal = {
  userId: "018f0000-0000-7000-8000-000000000001",
  adminSessionId: "018f0000-0000-7000-8000-000000000002",
};
const id = "018f0000-0000-7000-8000-000000000003";
const locality = {
  countryCode: "in",
  stateCode: "pb",
  cityName: "pathankot",
  name: "Synthetic locality",
  slug: "synthetic-locality",
  aliases: ["Synthetic"],
  postalCode: null,
  isActive: true,
};
const propertyType = {
  name: "Synthetic type",
  slug: "synthetic-type",
  sortOrder: 10,
  isActive: true,
  purposes: ["SALE", "RENT"],
};

test("validates catalog inputs without accepting controlled or malformed fields", () => {
  expect(adminPropertyTypeCreateSchema.safeParse(propertyType).success).toBe(true);
  expect(adminPropertyTypeCreateSchema.safeParse({ ...propertyType, purposes: ["SALE", "SALE"] }).success).toBe(false);
  expect(adminPropertyTypeCreateSchema.safeParse({ ...propertyType, purposes: [] }).success).toBe(false);
  expect(adminPropertyTypeCreateSchema.safeParse({ ...propertyType, slug: "../bad" }).success).toBe(false);
  expect(adminLocalityCreateSchema.safeParse({ ...locality, id }).success).toBe(false);
  expect(adminLocalityCreateSchema.safeParse({ ...locality, aliases: [42] }).success).toBe(false);
});

describe("admin catalog HTTP boundary", () => {
  let app;
  let auth;
  let repository;

  beforeEach(async () => {
    auth = { verifyAccessToken: jest.fn().mockResolvedValue(principal) };
    repository = {
      listPropertyTypes: jest.fn().mockResolvedValue([]),
      createPropertyType: jest.fn().mockResolvedValue({ id, ...propertyType }),
      updatePropertyType: jest.fn(),
      listLocalities: jest.fn().mockResolvedValue([]),
      createLocality: jest.fn().mockImplementation(async (_admin, input) => ({ id, ...input })),
      updateLocality: jest.fn(),
    };
    const module = await Test.createTestingModule({
      controllers: [AdminCatalogController],
      providers: [
        AccessTokenGuard,
        AdminCatalogService,
        { provide: AuthService, useValue: auth },
        { provide: PrismaAdminCatalogRepository, useValue: repository },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires an admin session and validates requests", async () => {
    await request(app.getHttpServer()).get("/admin/localities").expect(401);
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: principal.userId });
    await request(app.getHttpServer()).get("/admin/localities").set("Cookie", "property_access=valid").expect(403);
    await request(app.getHttpServer())
      .post("/admin/property-types")
      .set("Cookie", "property_access=valid")
      .send({ ...propertyType, purposes: ["SALE", "SALE"] })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/admin/localities/${id}`)
      .set("Cookie", "property_access=valid")
      .send({ cityName: "Amritsar" })
      .expect(400);
    expect(repository.listLocalities).not.toHaveBeenCalled();
    expect(repository.createPropertyType).not.toHaveBeenCalled();
    expect(repository.updateLocality).not.toHaveBeenCalled();
  });

  test("canonicalizes locality cities and paginates without leaking extra rows", async () => {
    const response = await request(app.getHttpServer())
      .post("/admin/localities")
      .set("Cookie", "property_access=valid")
      .send(locality)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(response.body.cityName).toBe("Pathankot");
    expect(repository.createLocality).toHaveBeenCalledWith(
      principal,
      expect.objectContaining({
        countryCode: "IN",
        stateCode: "PB",
        cityName: "Pathankot",
      }),
    );
    repository.listLocalities.mockResolvedValueOnce([response.body, { ...response.body, id: principal.userId }]);
    const list = await request(app.getHttpServer())
      .get("/admin/localities?pageSize=1")
      .set("Cookie", "property_access=valid")
      .expect(200);
    expect(adminLocalityListResponseSchema.safeParse(list.body).success).toBe(true);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.hasMore).toBe(true);
    await request(app.getHttpServer())
      .post("/admin/localities")
      .set("Cookie", "property_access=valid")
      .send({ ...locality, cityName: "No Such City" })
      .expect(400);
  });
});

test("surfaces audit failures during a catalog write", async () => {
  const error = new Error("audit unavailable");
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue([{ allowed: true, id }]),
    propertyTypePurpose: { createMany: jest.fn() },
    auditLog: { create: jest.fn().mockRejectedValue(error) },
  };
  const repository = new PrismaAdminCatalogRepository({ client: { $transaction: (fn) => fn(tx) } });
  await expect(repository.createPropertyType(principal, propertyType)).rejects.toBe(error);
});
