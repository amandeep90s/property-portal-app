import "reflect-metadata";

import { jest } from "@jest/globals";
import { Test } from "@nestjs/testing";
import cookieParser from "cookie-parser";
import request from "supertest";

import {
  viewingRequestCreateSchema,
  viewingRequestCustomerStatusInputSchema,
  viewingRequestCustomerStatusResponseSchema,
  viewingRequestListResponseSchema,
  viewingRequestResponseSchema,
  viewingRequestStatusInputSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaViewingRequestsRepository } from "@/listings/repositories/prisma-viewing-requests.repository.js";
import { ViewingRequestsController } from "@/listings/viewing-requests.controller.js";
import { ViewingRequestsService } from "@/listings/viewing-requests.service.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const customerId = "018f0000-0000-7000-8000-000000000001";
const sellerId = "018f0000-0000-7000-8000-000000000002";
const listingId = "018f0000-0000-7000-8000-000000000003";
const viewingRequestId = "018f0000-0000-7000-8000-000000000004";
const notificationId = "018f0000-0000-7000-8000-000000000005";
const listing = { id: listingId, slug: "available-listing", title: "Available listing" };
const makeWindow = (startOffsetHours = 2, endOffsetHours = 3) => ({
  startAt: new Date(Date.now() + startOffsetHours * 60 * 60 * 1000).toISOString(),
  endAt: new Date(Date.now() + endOffsetHours * 60 * 60 * 1000).toISOString(),
});
const requestedTimeWindows = [makeWindow()];
const createInput = { requestedTimeWindows };
const createdAt = new Date("2026-12-07T10:00:00.000Z");
const updatedAt = new Date("2026-12-07T10:00:00.000Z");
const response = {
  id: viewingRequestId,
  listing,
  requestedTimeWindows,
  status: "REQUESTED",
  createdAt: createdAt.toISOString(),
  updatedAt: updatedAt.toISOString(),
};

test("validates viewing windows and seller decisions", () => {
  expect(viewingRequestCreateSchema.safeParse(createInput).success).toBe(true);
  expect(viewingRequestResponseSchema.safeParse(response).success).toBe(true);
  expect(
    viewingRequestCreateSchema.safeParse({
      requestedTimeWindows: [makeWindow(), makeWindow(4, 5), makeWindow(6, 7)],
    }).success,
  ).toBe(true);
  expect(
    viewingRequestCreateSchema.safeParse({
      requestedTimeWindows: [makeWindow(), makeWindow(4, 5), makeWindow(6, 7), makeWindow(8, 9)],
    }).success,
  ).toBe(false);
  expect(
    viewingRequestCreateSchema.safeParse({
      requestedTimeWindows: [{ startAt: makeWindow(3, 2).startAt, endAt: makeWindow(3, 2).endAt }],
    }).success,
  ).toBe(false);
  expect(viewingRequestCreateSchema.safeParse({ ...createInput, unsupported: true }).success).toBe(false);
  expect(viewingRequestStatusInputSchema.safeParse({ status: "CONFIRMED" }).success).toBe(true);
  expect(viewingRequestStatusInputSchema.safeParse({ status: "COMPLETED" }).success).toBe(false);
  expect(viewingRequestCustomerStatusInputSchema.safeParse({ status: "CANCELLED" }).success).toBe(true);
  expect(viewingRequestCustomerStatusInputSchema.safeParse({ status: "COMPLETED" }).success).toBe(true);
  expect(viewingRequestCustomerStatusInputSchema.safeParse({ status: "CONFIRMED" }).success).toBe(false);
  expect(
    viewingRequestCustomerStatusResponseSchema.safeParse({
      id: viewingRequestId,
      status: "CANCELLED",
      updatedAt: updatedAt.toISOString(),
    }).success,
  ).toBe(true);
});

test("serializes request records and paginates without exposing customer contact data", async () => {
  const row = {
    ...response,
    createdAt,
    updatedAt,
  };
  const repository = {
    listForCustomer: jest.fn().mockResolvedValue([row, { ...row, id: "018f0000-0000-7000-8000-000000000005" }]),
  };
  const service = new ViewingRequestsService(repository);

  const result = await service.listForCustomer(customerId, { page: 1, pageSize: 1 });
  expect(viewingRequestListResponseSchema.safeParse(result).success).toBe(true);
  expect(result).toMatchObject({
    items: [{ id: viewingRequestId, status: "REQUESTED", requestedTimeWindows }],
    page: 1,
    pageSize: 1,
    hasMore: true,
  });
  expect(result.items[0]).not.toHaveProperty("customerPhone");
  expect(repository.listForCustomer).toHaveBeenCalledWith(customerId, { page: 1, pageSize: 1 });
});

describe("viewing request repository", () => {
  function makeTransaction(overrides = {}) {
    const transaction = {
      $queryRaw: jest.fn(),
      viewingRequest: {
        create: jest.fn().mockResolvedValue({
          id: viewingRequestId,
          listing,
          requestedTimeWindows,
          status: "REQUESTED",
          createdAt,
          updatedAt,
        }),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn().mockResolvedValue({
          id: viewingRequestId,
          status: "CONFIRMED",
          updatedAt,
        }),
      },
      auditLog: { create: jest.fn().mockResolvedValue({}) },
      notification: { create: jest.fn().mockResolvedValue({ id: notificationId }) },
      outboxEvent: { create: jest.fn().mockResolvedValue({}) },
      ...overrides,
    };
    const client = {
      $transaction: jest.fn((callback) => callback(transaction)),
    };
    return { repository: new PrismaViewingRequestsRepository({ client }), transaction };
  }

  test("creates a request and audit record atomically for a currently public listing", async () => {
    const now = new Date();
    const { repository, transaction } = makeTransaction();
    transaction.$queryRaw
      .mockResolvedValueOnce([{ id: listingId, sellerUserId: sellerId }])
      .mockResolvedValueOnce([{ now }]);

    await expect(repository.create(customerId, listingId, createInput)).resolves.toMatchObject({
      id: viewingRequestId,
      status: "REQUESTED",
    });
    expect(transaction.viewingRequest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          listingId,
          sellerUserId: sellerId,
          customerUserId: customerId,
          requestedTimeWindows: createInput.requestedTimeWindows,
        }),
      }),
    );
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: customerId,
        action: "VIEWING_REQUEST_CREATED",
        entityType: "VIEWING_REQUEST",
        entityId: viewingRequestId,
        metadata: { listingId, status: "REQUESTED" },
      },
    });
    expect(transaction.notification.create).toHaveBeenCalledWith({
      data: {
        userId: sellerId,
        channel: "EMAIL",
        type: "VIEWING_REQUEST_STATUS_CHANGED",
        payload: { viewingRequestId, status: "REQUESTED" },
      },
      select: { id: true },
    });
    expect(transaction.outboxEvent.create).toHaveBeenCalledWith({
      data: {
        aggregateType: "VIEWING_REQUEST",
        aggregateId: viewingRequestId,
        eventType: "VIEWING_REQUEST_NOTIFICATION_REQUESTED",
        payload: { notificationId },
      },
    });
  });

  test("rejects unavailable listings, self-requests, and windows outside the 30-day horizon", async () => {
    const unavailable = makeTransaction();
    unavailable.transaction.$queryRaw.mockResolvedValueOnce([]);
    await expect(unavailable.repository.create(customerId, listingId, createInput)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(unavailable.transaction.viewingRequest.create).not.toHaveBeenCalled();

    const ownListing = makeTransaction();
    ownListing.transaction.$queryRaw.mockResolvedValueOnce([{ id: listingId, sellerUserId: customerId }]);
    await expect(ownListing.repository.create(customerId, listingId, createInput)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(ownListing.transaction.viewingRequest.create).not.toHaveBeenCalled();

    const tooFar = makeTransaction();
    const now = new Date();
    tooFar.transaction.$queryRaw
      .mockResolvedValueOnce([{ id: listingId, sellerUserId: sellerId }])
      .mockResolvedValueOnce([{ now }]);
    await expect(
      tooFar.repository.create(customerId, listingId, {
        requestedTimeWindows: [makeWindow(24 * 31, 24 * 31 + 1)],
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    expect(tooFar.transaction.viewingRequest.create).not.toHaveBeenCalled();
  });

  test("limits seller decisions to owned pending requests and audits accepted decisions", async () => {
    const { repository, transaction } = makeTransaction();
    transaction.$queryRaw
      .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: createdAt }])
      .mockResolvedValueOnce([{ role: "OWNER" }])
      .mockResolvedValueOnce([{ id: viewingRequestId, status: "REQUESTED", customerUserId: customerId }]);

    await expect(repository.updateStatus(sellerId, viewingRequestId, { status: "CONFIRMED" })).resolves.toMatchObject({
      status: "CONFIRMED",
    });
    expect(transaction.viewingRequest.update).toHaveBeenCalledWith({
      where: { id: viewingRequestId },
      data: { status: "CONFIRMED" },
      select: { id: true, status: true, updatedAt: true },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: sellerId,
        action: "VIEWING_REQUEST_STATUS_CHANGED",
        entityType: "VIEWING_REQUEST",
        entityId: viewingRequestId,
        metadata: { from: "REQUESTED", to: "CONFIRMED" },
      },
    });
    expect(transaction.notification.create).toHaveBeenCalledWith({
      data: {
        userId: customerId,
        channel: "EMAIL",
        type: "VIEWING_REQUEST_STATUS_CHANGED",
        payload: { viewingRequestId, status: "CONFIRMED" },
      },
      select: { id: true },
    });

    const alreadyDecided = makeTransaction();
    alreadyDecided.transaction.$queryRaw
      .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: createdAt }])
      .mockResolvedValueOnce([{ role: "DEALER" }])
      .mockResolvedValueOnce([{ id: viewingRequestId, status: "CONFIRMED", customerUserId: customerId }]);
    await expect(
      alreadyDecided.repository.updateStatus(sellerId, viewingRequestId, { status: "DECLINED" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(alreadyDecided.transaction.viewingRequest.update).not.toHaveBeenCalled();
  });

  test("customers can cancel requested viewings and complete confirmed ones", async () => {
    const notOwned = makeTransaction();
    notOwned.transaction.$queryRaw.mockResolvedValueOnce([]);
    await expect(
      notOwned.repository.updateCustomerStatus(customerId, viewingRequestId, { status: "CANCELLED" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(notOwned.transaction.viewingRequest.update).not.toHaveBeenCalled();

    const { repository, transaction } = makeTransaction();
    transaction.viewingRequest.update.mockResolvedValue({
      id: viewingRequestId,
      status: "CANCELLED",
      updatedAt,
    });
    transaction.$queryRaw.mockResolvedValueOnce([
      {
        id: viewingRequestId,
        status: "REQUESTED",
        sellerUserId: sellerId,
      },
    ]);

    await expect(
      repository.updateCustomerStatus(customerId, viewingRequestId, { status: "CANCELLED" }),
    ).resolves.toMatchObject({ status: "CANCELLED" });
    expect(transaction.viewingRequest.update).toHaveBeenCalledWith({
      where: { id: viewingRequestId },
      data: { status: "CANCELLED" },
      select: { id: true, status: true, updatedAt: true },
    });
    expect(transaction.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorUserId: customerId,
        action: "CUSTOMER_VIEWING_REQUEST_STATUS_CHANGED",
        entityType: "VIEWING_REQUEST",
        entityId: viewingRequestId,
        metadata: { from: "REQUESTED", to: "CANCELLED" },
      },
    });
    expect(transaction.notification.create).toHaveBeenCalledWith({
      data: {
        userId: sellerId,
        channel: "EMAIL",
        type: "VIEWING_REQUEST_STATUS_CHANGED",
        payload: { viewingRequestId, status: "CANCELLED" },
      },
      select: { id: true },
    });

    const cannotComplete = makeTransaction();
    cannotComplete.transaction.$queryRaw.mockResolvedValueOnce([
      {
        id: viewingRequestId,
        status: "REQUESTED",
        sellerUserId: sellerId,
      },
    ]);
    await expect(
      cannotComplete.repository.updateCustomerStatus(customerId, viewingRequestId, { status: "COMPLETED" }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(cannotComplete.transaction.viewingRequest.update).not.toHaveBeenCalled();

    const completeConfirmed = makeTransaction();
    completeConfirmed.transaction.$queryRaw.mockResolvedValueOnce([
      {
        id: viewingRequestId,
        status: "CONFIRMED",
        sellerUserId: sellerId,
      },
    ]);
    completeConfirmed.transaction.viewingRequest.update.mockResolvedValue({
      id: viewingRequestId,
      status: "COMPLETED",
      updatedAt,
    });
    await expect(
      completeConfirmed.repository.updateCustomerStatus(customerId, viewingRequestId, { status: "COMPLETED" }),
    ).resolves.toMatchObject({ status: "COMPLETED" });
  });

  test("scopes customer and seller lists and requires an owner or dealer for seller access", async () => {
    const { repository, transaction } = makeTransaction();
    transaction.$queryRaw
      .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: createdAt }])
      .mockResolvedValueOnce([{ role: "OWNER" }]);
    const query = { page: 2, pageSize: 10, status: "REQUESTED" };

    await repository.listForSeller(sellerId, query);
    expect(transaction.viewingRequest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sellerUserId: sellerId, status: "REQUESTED" },
        skip: 10,
        take: 11,
      }),
    );

    await repository.listForCustomer(customerId, { page: 1, pageSize: 20 });
    expect(transaction.viewingRequest.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { customerUserId: customerId },
        skip: 0,
        take: 21,
      }),
    );

    const customerOnly = makeTransaction();
    customerOnly.transaction.$queryRaw
      .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: createdAt }])
      .mockResolvedValueOnce([{ role: "CUSTOMER" }]);
    await expect(customerOnly.repository.listForSeller(customerId, { page: 1, pageSize: 20 })).rejects.toMatchObject({
      code: "CAPABILITY_REQUIRED",
    });
    expect(customerOnly.transaction.viewingRequest.findMany).not.toHaveBeenCalled();
  });
});

describe("viewing request HTTP boundaries", () => {
  let app;
  let viewingRequests;

  beforeEach(async () => {
    viewingRequests = {
      create: jest.fn().mockResolvedValue(response),
      listForCustomer: jest.fn().mockResolvedValue({
        items: [response],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      listForSeller: jest.fn().mockResolvedValue({
        items: [response],
        page: 1,
        pageSize: 20,
        hasMore: false,
      }),
      updateStatus: jest.fn().mockResolvedValue({
        id: viewingRequestId,
        status: "CONFIRMED",
        updatedAt: updatedAt.toISOString(),
      }),
      updateCustomerStatus: jest.fn().mockResolvedValue({
        id: viewingRequestId,
        status: "CANCELLED",
        updatedAt: updatedAt.toISOString(),
      }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [ViewingRequestsController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        {
          provide: AuthService,
          useValue: { verifyAccessToken: jest.fn().mockResolvedValue({ userId: customerId }) },
        },
        { provide: ViewingRequestsService, useValue: viewingRequests },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires authentication and scopes customer and seller routes to the current account", async () => {
    await request(app.getHttpServer()).post(`/listings/${listingId}/viewing-requests`).send(createInput).expect(401);

    await request(app.getHttpServer())
      .post(`/listings/${listingId}/viewing-requests`)
      .set("Cookie", "property_access=valid")
      .send(createInput)
      .expect("Cache-Control", "no-store")
      .expect(201);
    expect(viewingRequests.create).toHaveBeenCalledWith(customerId, listingId, createInput);

    await request(app.getHttpServer()).get("/viewing-requests/me").set("Cookie", "property_access=valid").expect(200);
    expect(viewingRequests.listForCustomer).toHaveBeenCalledWith(customerId, {
      page: 1,
      pageSize: 20,
    });

    await request(app.getHttpServer())
      .get("/seller/viewing-requests")
      .set("Cookie", "property_access=valid")
      .expect(200);
    expect(viewingRequests.listForSeller).toHaveBeenCalledWith(customerId, {
      page: 1,
      pageSize: 20,
    });

    await request(app.getHttpServer())
      .patch(`/seller/viewing-requests/${viewingRequestId}`)
      .set("Cookie", "property_access=valid")
      .send({ status: "CONFIRMED" })
      .expect(200);
    expect(viewingRequests.updateStatus).toHaveBeenCalledWith(customerId, viewingRequestId, {
      status: "CONFIRMED",
    });

    await request(app.getHttpServer())
      .patch(`/viewing-requests/${viewingRequestId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "CANCELLED" })
      .expect("Cache-Control", "no-store")
      .expect(200);
    expect(viewingRequests.updateCustomerStatus).toHaveBeenCalledWith(customerId, viewingRequestId, {
      status: "CANCELLED",
    });
  });

  test("rejects invalid time windows, status values, and identifiers before service calls", async () => {
    await request(app.getHttpServer())
      .post(`/listings/${listingId}/viewing-requests`)
      .set("Cookie", "property_access=valid")
      .send({ requestedTimeWindows: [] })
      .expect(400);
    await request(app.getHttpServer())
      .post("/listings/not-a-uuid/viewing-requests")
      .set("Cookie", "property_access=valid")
      .send(createInput)
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/seller/viewing-requests/${viewingRequestId}`)
      .set("Cookie", "property_access=valid")
      .send({ status: "COMPLETED" })
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/viewing-requests/${viewingRequestId}/status`)
      .set("Cookie", "property_access=valid")
      .send({ status: "CONFIRMED" })
      .expect(400);
    expect(viewingRequests.create).not.toHaveBeenCalled();
    expect(viewingRequests.updateStatus).not.toHaveBeenCalled();
    expect(viewingRequests.updateCustomerStatus).not.toHaveBeenCalled();
  });
});
