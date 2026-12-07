import "reflect-metadata";
import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import {
  savedSearchCreateSchema,
  savedSearchListResponseSchema,
  savedSearchResponseSchema,
  savedSearchUpdateSchema,
} from "@repo/contracts";
import cookieParser from "cookie-parser";
import request from "supertest";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { SavedSearchesController } from "@/listings/saved-searches.controller.js";
import { SavedSearchesService } from "@/listings/saved-searches.service.js";
import { PrismaSavedSearchesRepository } from "@/listings/repositories/prisma-saved-searches.repository.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const userId = "018f0000-0000-7000-8000-000000000001";
const savedSearchId = "018f0000-0000-7000-8000-000000000002";
const createInput = { criteria: { purpose: "SALE", cityName: "  Pathankot " } };
const criteria = { purpose: "SALE", cityName: "Pathankot", sort: "newest" };
const createdAt = new Date("2026-12-07T10:00:00.000Z");
const updatedAt = new Date("2026-12-07T10:00:00.000Z");
const row = {
  id: savedSearchId,
  criteria,
  alertFrequency: "OFF",
  createdAt,
  updatedAt,
};
const response = {
  ...row,
  createdAt: createdAt.toISOString(),
  updatedAt: updatedAt.toISOString(),
};

test("validates saved-search filters, price ranges, and strict input", () => {
  expect(savedSearchCreateSchema.safeParse(createInput).success).toBe(true);
  expect(savedSearchCreateSchema.safeParse({ criteria: {} }).success).toBe(false);
  expect(savedSearchCreateSchema.safeParse({ ...createInput, alertFrequency: "ONCE" }).success).toBe(false);
  expect(savedSearchUpdateSchema.safeParse({
    criteria: { purpose: "SALE" },
    alertFrequency: "WEEKLY",
  }).success).toBe(true);
  expect(savedSearchUpdateSchema.safeParse({ alertFrequency: "DAILY" }).success).toBe(true);
  expect(savedSearchUpdateSchema.safeParse({}).success).toBe(false);
  expect(savedSearchCreateSchema.safeParse({ criteria: { sort: "newest" } }).success).toBe(false);
  expect(
    savedSearchCreateSchema.safeParse({
      criteria: { minPrice: "2000000", maxPrice: "1000000" },
    }).success,
  ).toBe(false);
  expect(
    savedSearchCreateSchema.safeParse({
      criteria: { purpose: "SALE", exactAddress: "private" },
    }).success,
  ).toBe(false);
  expect(savedSearchResponseSchema.safeParse(response).success).toBe(true);
});

test("serializes and paginates saved searches", async () => {
  const repository = {
    list: jest.fn().mockResolvedValue([row, { ...row, id: "018f0000-0000-7000-8000-000000000003" }]),
  };
  const service = new SavedSearchesService(repository);

  const result = await service.list(userId, { page: 1, pageSize: 1 });
  expect(savedSearchListResponseSchema.safeParse(result).success).toBe(true);
  expect(result).toMatchObject({
    items: [{ id: savedSearchId, criteria, alertFrequency: "OFF" }],
    page: 1,
    pageSize: 1,
    hasMore: true,
  });
  expect(repository.list).toHaveBeenCalledWith(userId, { page: 1, pageSize: 1 });
});

describe("saved-search repository", () => {
  function makeRepository() {
    const transaction = {
      $queryRaw: jest.fn(),
      savedSearch: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn().mockResolvedValue(row),
        update: jest.fn().mockResolvedValue(row),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
    };
    const client = {
      $transaction: jest.fn((callback) => callback(transaction)),
    };
    return { repository: new PrismaSavedSearchesRepository({ client }), transaction };
  }

  test("creates searches with alerts off and audits only non-sensitive metadata", async () => {
    const { repository, transaction } = makeRepository();

    await expect(repository.create(userId, { criteria })).resolves.toEqual(row);
    expect(transaction.savedSearch.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userId, criteria, alertFrequency: "OFF", lastCheckedAt: null },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: userId,
        action: "SAVED_SEARCH_CREATED",
        entityType: "SAVED_SEARCH",
        entityId: savedSearchId,
        metadata: { alertFrequency: "OFF" },
      },
    });
  });

  test("allows an explicit digest frequency and resets its processing window", async () => {
    const { repository, transaction } = makeRepository();

    await repository.create(userId, { criteria, alertFrequency: "DAILY" });
    expect(transaction.savedSearch.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          criteria,
          alertFrequency: "DAILY",
          lastCheckedAt: expect.any(Date),
        }),
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ metadata: { alertFrequency: "DAILY" } }),
      }),
    );
  });

  test("lists and updates only the current user's saved searches", async () => {
    const { repository, transaction } = makeRepository();
    const query = { page: 2, pageSize: 10 };
    await repository.list(userId, query);
    expect(transaction.savedSearch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        skip: 10,
        take: 11,
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          actorUserId: userId,
          action: "SAVED_SEARCHES_VIEWED",
          metadata: expect.objectContaining({ page: 2, pageSize: 10 }),
        }),
      }),
    );

    transaction.$queryRaw.mockResolvedValueOnce([{ id: savedSearchId, alertFrequency: "OFF" }]);
    await expect(repository.update(userId, savedSearchId, { criteria }))
      .resolves.toEqual(row);
    expect(transaction.savedSearch.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: {
          criteria,
          alertFrequency: "OFF",
          lastCheckedAt: null,
        },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: { changedFields: ["criteria"], alertFrequency: "OFF" },
        }),
      }),
    );

    transaction.$queryRaw.mockResolvedValueOnce([{ id: savedSearchId, alertFrequency: "OFF" }]);
    await expect(repository.update(userId, savedSearchId, { alertFrequency: "WEEKLY" }))
      .resolves.toEqual(row);
    expect(transaction.savedSearch.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: savedSearchId },
        data: {
          alertFrequency: "WEEKLY",
          lastCheckedAt: expect.any(Date),
        },
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          metadata: { changedFields: ["alertFrequency"], alertFrequency: "WEEKLY" },
        }),
      }),
    );

    transaction.$queryRaw.mockResolvedValueOnce([]);
    await expect(repository.update(userId, savedSearchId, { criteria }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(transaction.savedSearch.update).toHaveBeenCalledTimes(2);
  });

  test("deletes only an owned search and treats repeated deletion as successful", async () => {
    const { repository, transaction } = makeRepository();
    await repository.remove(userId, savedSearchId);
    expect(transaction.savedSearch.deleteMany).toHaveBeenCalledWith({
      where: { id: savedSearchId, userId },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: "SAVED_SEARCH_DELETED",
          entityId: savedSearchId,
        }),
      }),
    );

    transaction.savedSearch.deleteMany.mockResolvedValueOnce({ count: 0 });
    await expect(repository.remove(userId, savedSearchId)).resolves.toBeUndefined();
    expect(transaction.auditLog.create).toHaveBeenCalledTimes(1);
  });
});

describe("saved-search HTTP boundaries", () => {
  let app;
  let savedSearches;

  beforeEach(async () => {
    savedSearches = {
      list: jest.fn().mockResolvedValue({
        items: [response],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      create: jest.fn().mockResolvedValue(response),
      update: jest.fn().mockResolvedValue(response),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [SavedSearchesController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId }) },
        },
        { provide: SavedSearchesService, useValue: savedSearches },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and scopes CRUD operations to the current account", async () => {
    await request(app.getHttpServer()).get("/saved-searches").expect(401);

    await request(app.getHttpServer())
      .get("/saved-searches?page=1&pageSize=10")
      .set("Cookie", "property_access=valid")
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(savedSearches.list).toHaveBeenCalledWith(userId, { page: 1, pageSize: 10 });

    await request(app.getHttpServer())
      .post("/saved-searches")
      .set("Cookie", "property_access=valid")
      .send(createInput)
      .expect(201);
    expect(savedSearches.create).toHaveBeenCalledWith(userId, { criteria });

    await request(app.getHttpServer())
      .post("/saved-searches")
      .set("Cookie", "property_access=valid")
      .send({ ...createInput, alertFrequency: "WEEKLY" })
      .expect(201);
    expect(savedSearches.create).toHaveBeenLastCalledWith(userId, {
      criteria,
      alertFrequency: "WEEKLY",
    });

    await request(app.getHttpServer())
      .patch(`/saved-searches/${savedSearchId}`)
      .set("Cookie", "property_access=valid")
      .send({ criteria: { purpose: "RENT" } })
      .expect(200);
    expect(savedSearches.update).toHaveBeenCalledWith(userId, savedSearchId, {
      criteria: { purpose: "RENT", sort: "newest" },
    });
    await request(app.getHttpServer())
      .patch(`/saved-searches/${savedSearchId}`)
      .set("Cookie", "property_access=valid")
      .send({ alertFrequency: "DAILY" })
      .expect(200);
    expect(savedSearches.update).toHaveBeenLastCalledWith(userId, savedSearchId, {
      alertFrequency: "DAILY",
    });

    await request(app.getHttpServer())
      .delete(`/saved-searches/${savedSearchId}`)
      .set("Cookie", "property_access=valid")
      .expect(204);
    expect(savedSearches.remove).toHaveBeenCalledWith(userId, savedSearchId);
  });

  test("rejects malformed search criteria and identifiers", async () => {
    await request(app.getHttpServer())
      .post("/saved-searches")
      .set("Cookie", "property_access=valid")
      .send({ criteria: {} })
      .expect(400);
    await request(app.getHttpServer())
      .patch("/saved-searches/not-a-uuid")
      .set("Cookie", "property_access=valid")
      .send(createInput)
      .expect(400);
    expect(savedSearches.create).not.toHaveBeenCalled();
    expect(savedSearches.update).not.toHaveBeenCalled();
  });
});
