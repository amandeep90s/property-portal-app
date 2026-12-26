import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaListingPublicationRepository } from "@/listings/repositories/prisma-listing-publication.repository.js";

const databaseUrl = process.env.LISTING_LIFECYCLE_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("enforces seller listing lifecycle transitions and audits them", async () => {
  const client = createPrismaClient(databaseUrl);
  const sellerId = randomUUID();
  const typeId = randomUUID();
  const saleId = randomUUID();
  const rentId = randomUUID();
  const expiredId = randomUUID();
  const rollback = new Error("rollback listing lifecycle fixtures");

  let thrown;
  try {
    await client.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
      await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${sellerId}::uuid, 'OWNER')
      `;
      await transaction.$executeRaw`
        INSERT INTO "property_types" ("id", "name", "slug", "is_active", "updated_at")
        VALUES (${typeId}::uuid, 'Lifecycle Test Property', ${`lifecycle-${typeId}`}, true, statement_timestamp())
      `;
      await transaction.$executeRaw`
        INSERT INTO "property_type_purposes" ("property_type_id", "purpose")
        VALUES (${typeId}::uuid, 'SALE'), (${typeId}::uuid, 'RENT')
      `;
      await transaction.$executeRaw`
        INSERT INTO "listings" (
          "id", "seller_user_id", "title", "slug", "description", "purpose",
          "property_type_id", "country_code", "country_name", "state_code",
          "state_name", "city_name", "price_type", "status", "published_at",
          "expires_at", "last_confirmed_available_at", "updated_at"
        ) VALUES
          (${saleId}::uuid, ${sellerId}::uuid, 'Lifecycle sale', ${`sale-${saleId}`},
            'Synthetic listing for lifecycle test', 'SALE', ${typeId}::uuid, 'IN',
            'India', 'PB', 'Punjab', 'Pathankot', 'TOTAL', 'PUBLISHED',
            statement_timestamp(), statement_timestamp() + INTERVAL '30 days',
            statement_timestamp(), statement_timestamp()),
          (${rentId}::uuid, ${sellerId}::uuid, 'Lifecycle rent', ${`rent-${rentId}`},
            'Synthetic listing for lifecycle test', 'RENT', ${typeId}::uuid, 'IN',
            'India', 'PB', 'Punjab', 'Pathankot', 'MONTHLY', 'PUBLISHED',
            statement_timestamp(), statement_timestamp() + INTERVAL '30 days',
            statement_timestamp(), statement_timestamp()),
          (${expiredId}::uuid, ${sellerId}::uuid, 'Lifecycle expired', ${`expired-${expiredId}`},
            'Synthetic listing for lifecycle test', 'SALE', ${typeId}::uuid, 'IN',
            'India', 'PB', 'Punjab', 'Pathankot', 'TOTAL', 'EXPIRED',
            statement_timestamp() - INTERVAL '90 days', statement_timestamp() - INTERVAL '1 day',
            statement_timestamp() - INTERVAL '90 days', statement_timestamp())
      `;

      const repository = new PrismaListingPublicationRepository({
        client: { $transaction: (callback) => callback(transaction) },
      });

      expect((await repository.pause(sellerId, saleId)).status).toBe("PAUSED");
      const confirmed = await repository.confirmAvailability(sellerId, saleId, async () => {});
      expect(confirmed.status).toBe("PUBLISHED");
      expect(confirmed.lastConfirmedAvailableAt).toBeInstanceOf(Date);
      expect((await repository.markSold(sellerId, saleId)).status).toBe("SOLD");
      await expect(repository.markSold(sellerId, saleId)).rejects.toMatchObject({
        code: "INVALID_INPUT",
      });
      await expect(repository.markSold(sellerId, rentId)).rejects.toMatchObject({
        code: "INVALID_INPUT",
      });
      expect((await repository.renew(sellerId, expiredId)).status).toBe("DRAFT");
      await expect(repository.renew(sellerId, expiredId)).rejects.toMatchObject({
        code: "INVALID_INPUT",
      });
      await expect(repository.pause(sellerId, randomUUID())).rejects.toMatchObject({
        code: "NOT_FOUND",
      });

      const audits = await transaction.auditLog.findMany({
        where: { entityType: "LISTING", entityId: { in: [saleId, expiredId] } },
      });
      expect(audits.map((audit) => audit.action).sort()).toEqual([
        "LISTING_AVAILABILITY_CONFIRMED",
        "LISTING_MARKED_SOLD",
        "LISTING_PAUSED",
        "LISTING_RENEWED",
      ]);
      throw rollback;
    });
  } catch (error) {
    thrown = error;
  } finally {
    await client.$disconnect();
  }
  expect(thrown).toBe(rollback);
});

databaseTest(
  "loads the scoped moderation queue and transitions a listing through review",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const sellerId = randomUUID();
    const sessionId = randomUUID();
    const listingId = randomUUID();
    const city = `Test-${randomUUID()}`;
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback listing moderation fixtures");

    try {
      await client.$transaction(
        async (transaction) => {
          await transaction.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${adminId}::uuid, 'ADMIN'), (${sellerId}::uuid, 'OWNER')
      `;
          await transaction.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await transaction.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid)
      `;
          const propertyType = await transaction.propertyType.create({
            data: { name: "Synthetic property", slug: `test-${randomUUID()}`, sortOrder: 0 },
          });
          await transaction.listing.create({
            data: {
              id: listingId,
              sellerUserId: sellerId,
              title: "Synthetic listing",
              slug: `test-${randomUUID()}`,
              description: "Synthetic moderation test listing",
              purpose: "SALE",
              propertyTypeId: propertyType.id,
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: city,
              priceType: "TOTAL",
              status: "PENDING_REVIEW",
            },
          });
          const repository = new PrismaListingPublicationRepository({
            client: { $transaction: (callback) => callback(transaction) },
          });
          const query = { page: 1, pageSize: 20 };
          expect(await repository.listQueue(principal, query)).toEqual([
            expect.objectContaining({ id: listingId, submittedAt: null }),
          ]);
          expect(await repository.findForReview(principal, listingId)).toMatchObject({ submittedAt: null });
          await transaction.auditLog.create({
            data: {
              actorUserId: sellerId,
              action: "LISTING_SUBMITTED_FOR_REVIEW",
              entityType: "LISTING",
              entityId: listingId,
            },
          });
          expect((await repository.listQueue(principal, query)).map((row) => row.id)).toEqual([listingId]);
          expect(
            (await repository.listQueue(principal, { ...query, status: "PENDING_REVIEW" })).map((row) => row.id),
          ).toEqual([listingId]);
          expect(await repository.listQueue(principal, { ...query, status: "UNDER_REVIEW" })).toEqual([]);
          expect((await repository.startReview(principal, listingId)).status).toBe("UNDER_REVIEW");
          expect((await repository.findForReview(principal, listingId)).status).toBe("UNDER_REVIEW");
          expect(
            (await repository.listQueue(principal, { ...query, status: "UNDER_REVIEW" })).map((row) => row.id),
          ).toEqual([listingId]);
          expect((await repository.listSellerListings(sellerId, query))[0].status).toBe("UNDER_REVIEW");
          expect((await repository.reject(principal, listingId, "Please update the listing")).status).toBe("REJECTED");
          expect(await repository.listQueue(principal, query)).toEqual([]);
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
