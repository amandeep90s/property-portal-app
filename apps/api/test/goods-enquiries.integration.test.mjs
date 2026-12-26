import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { GoodsEnquiriesRepository } from "@/goods/goods-enquiries.repository.js";

const databaseUrl = process.env.GOODS_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "records goods consent, suppresses repeats and restricts seller access",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const sellerId = randomUUID();
    const otherSellerId = randomUUID();
    const rollback = new Error("rollback goods enquiry fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "phone", "status", "email_verified_at", "phone_verified_at", "updated_at")
        VALUES (${sellerId}::uuid, '+919876543201', 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp()),
          (${otherSellerId}::uuid, '+919876543202', 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${sellerId}::uuid, 'OWNER'), (${otherSellerId}::uuid, 'DEALER')`;
          await tx.$executeRaw`
        INSERT INTO "user_profiles" ("user_id", "username", "full_name", "country_code", "country_name", "state_code", "state_name", "city_name", "updated_at")
        VALUES (${sellerId}::uuid, ${`test-${sellerId}`}, 'Seller', 'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp())
      `;
          const listing = await tx.goodsListing.create({
            data: {
              sellerUserId: sellerId,
              title: "Synthetic goods",
              description: "Synthetic goods enquiry listing",
              condition: "Used",
              categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: {} },
              offer: { type: "SALE", askingPriceInr: "1000" },
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Pathankot",
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          const repository = new GoodsEnquiriesRepository({ client: { $transaction: (callback) => callback(tx) } });
          const input = {
            customerName: "Synthetic customer",
            customerPhone: "+919876543210",
            consent: true,
            consentNoticeVersion: "goods-contact-v1",
            marketingOptIn: false,
          };
          const created = await repository.create(listing.id, input);
          expect(created.seller).toEqual({ name: "Seller", phone: "+919876543201" });
          expect(await repository.create(listing.id, input)).toEqual(created);
          expect(await tx.goodsEnquiry.count({ where: { goodsListingId: listing.id } })).toBe(1);
          expect(await tx.notification.count({ where: { userId: sellerId, type: "GOODS_ENQUIRY_RECEIVED" } })).toBe(1);
          expect(
            await tx.outboxEvent.count({
              where: { aggregateId: created.id, eventType: "GOODS_ENQUIRY_NOTIFICATION_REQUESTED" },
            }),
          ).toBe(1);
          expect(await tx.goodsEnquiry.findUniqueOrThrow({ where: { id: created.id } })).toMatchObject({
            consent: true,
            consentNoticeVersion: "goods-contact-v1",
            marketingOptIn: false,
          });
          for (let index = 0; index < 5; index += 1) {
            await tx.goodsEnquiry.create({
              data: {
                goodsListingId: listing.id,
                sellerUserId: sellerId,
                customerName: "Synthetic customer",
                customerPhone: "+919876543212",
                consent: true,
                consentAt: new Date(),
                consentNoticeVersion: "goods-contact-v1",
                contactRevealedAt: new Date(),
              },
            });
          }
          const anotherListing = await tx.goodsListing.create({
            data: {
              sellerUserId: sellerId,
              title: "Another synthetic item",
              description: "Synthetic goods enquiry listing",
              condition: "Used",
              categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: {} },
              offer: { type: "SALE", askingPriceInr: "1000" },
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Pathankot",
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          await expect(
            repository.create(anotherListing.id, { ...input, customerPhone: "+919876543212" }),
          ).rejects.toMatchObject({ code: "RATE_LIMITED" });
          expect(
            (await repository.listForSeller(sellerId, { page: 1, pageSize: 20 })).items.map((item) => item.id),
          ).toContain(created.id);
          expect((await repository.listForSeller(otherSellerId, { page: 1, pageSize: 20 })).items).toHaveLength(0);
          await expect(
            repository.updateStatus(otherSellerId, created.id, { status: "CONTACTED" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect((await repository.updateStatus(sellerId, created.id, { status: "CONTACTED" })).status).toBe(
            "CONTACTED",
          );
          await expect(repository.create(listing.id, input, sellerId)).rejects.toMatchObject({ code: "FORBIDDEN" });
          await tx.goodsListing.update({
            where: { id: listing.id },
            data: { expiresAt: new Date(Date.now() - 86400000) },
          });
          await expect(repository.create(listing.id, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.goodsListing.update({ where: { id: listing.id }, data: { status: "PAUSED" } });
          await expect(repository.create(listing.id, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
          throw rollback;
        },
        { timeout: 30_000 },
      );
      throw new Error("Test transaction unexpectedly committed");
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      await client.$disconnect();
    }
  },
  40_000,
);
