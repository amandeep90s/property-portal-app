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
      const confirmed = await repository.confirmAvailability(sellerId, saleId);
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
