import "reflect-metadata";

import { jest } from "@jest/globals";

import { adminEnquiryListResponseSchema } from "@repo/contracts";
import { AdminEnquiriesService } from "@/admin/admin-enquiries.service.js";
import { PrismaAdminEnquiriesRepository } from "@/admin/repositories/prisma-admin-enquiries.repository.js";

test("requires an admin session and limits returned rows to the requested page", async () => {
  const row = {
    id: "018f0000-0000-7000-8000-000000000001",
    listingId: "018f0000-0000-7000-8000-000000000002",
    listingSlug: "property",
    listingTitle: "Property",
    customerName: "Customer",
    customerUserId: null,
    sellerId: "018f0000-0000-7000-8000-000000000003",
    sellerName: "Seller",
    sellerUsername: "seller",
    sellerCapabilities: ["DEALER"],
    status: "NEW",
    contactRevealedAt: new Date("2026-01-01T00:00:00Z"),
    createdAt: new Date("2026-01-01T00:00:00Z"),
  };
  const repository = { list: jest.fn().mockResolvedValue([row, row]) };
  const settings = { NODE_ENV: "test", ADMIN_ENQUIRIES_ENABLED: "true" };
  const service = new AdminEnquiriesService(repository, { get: (key) => settings[key] });
  const query = { page: 1, pageSize: 1 };
  await expect(service.list({ userId: row.id }, query)).rejects.toThrow();
  expect(repository.list).not.toHaveBeenCalled();
  const principal = { userId: row.id, adminSessionId: row.listingId };
  settings.ADMIN_ENQUIRIES_ENABLED = "false";
  await expect(service.list(principal, query)).rejects.toThrow("unavailable");
  expect(repository.list).not.toHaveBeenCalled();
  settings.NODE_ENV = "production";
  settings.ADMIN_ENQUIRIES_ENABLED = "true";
  const result = await service.list(principal, query);
  expect(adminEnquiryListResponseSchema.safeParse(result).success).toBe(true);
  expect(result.items).toHaveLength(1);
  expect(result.hasMore).toBe(true);
  expect(result.items[0].seller).toEqual({
    id: row.sellerId,
    name: "Seller",
    username: "seller",
    capabilities: ["DEALER"],
  });
  expect(result.items[0]).not.toHaveProperty("customerPhone");
  expect(repository.list).toHaveBeenCalledWith(principal, query);
});

test("does not return enquiry details when audit recording fails", async () => {
  const failure = new Error("audit unavailable");
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: "enquiry" }]),
    auditLog: { create: jest.fn().mockRejectedValue(failure) },
  };
  const repository = new PrismaAdminEnquiriesRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });
  await expect(repository.list({ userId: "admin", adminSessionId: "session" }, { page: 1, pageSize: 20 })).rejects.toBe(
    failure,
  );
});
