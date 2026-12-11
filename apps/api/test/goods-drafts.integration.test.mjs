import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { createPrismaClient } from "@repo/db";
import { GoodsDraftsRepository } from "@/goods/goods-drafts.repository.js";

const databaseUrl = process.env.GOODS_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("keeps goods drafts private, validated and auditable", async () => {
  const client = createPrismaClient(databaseUrl);
  const ownerId = randomUUID();
  const dealerId = randomUUID();
  const customerId = randomUUID();
  const localityId = randomUUID();
  const rollback = new Error("rollback goods test fixtures");
  const input = {
    title: "Synthetic car",
    description: "Private draft",
    condition: "Used",
    categoryDetails: { category: "CARS", schemaVersion: 1, attributes: { mileageKm: 100 } },
    offer: { type: "SALE", askingPriceInr: "9223372036854775807" },
    countryCode: "IN",
    stateCode: "PB",
    cityName: "Pathankot",
    localityId,
  };
  try {
    await client.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${ownerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${dealerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${customerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
      await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${ownerId}::uuid, 'OWNER'), (${dealerId}::uuid, 'DEALER')
      `;
      await tx.$executeRaw`
        INSERT INTO "localities" ("id", "country_code", "state_code", "city_name", "name", "slug", "updated_at")
        VALUES (${localityId}::uuid, 'IN', 'PB', 'Pathankot', 'Synthetic', ${`test-${localityId}`}, statement_timestamp())
      `;
      const repository = new GoodsDraftsRepository({ client: { $transaction: (callback) => callback(tx) } });
      await expect(repository.create(customerId, input)).rejects.toMatchObject({ code: "CAPABILITY_REQUIRED" });
      await expect(repository.create(ownerId, { ...input, cityName: "Amritsar" }))
        .rejects.toMatchObject({ code: "INVALID_INPUT" });
      const created = await repository.create(ownerId, input);
      expect(created).toMatchObject({ status: "DRAFT", categoryDetails: input.categoryDetails, offer: input.offer });
      expect(created).not.toHaveProperty("sellerUserId");
      expect((await repository.list(ownerId, 1, 20)).items.map((item) => item.id)).toContain(created.id);
      expect((await repository.list(dealerId, 1, 20)).items).toHaveLength(0);
      await expect(repository.find(dealerId, created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(repository.update(dealerId, created.id, { title: "Not mine" }))
        .rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(repository.remove(dealerId, created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      const updated = await repository.update(ownerId, created.id, {
        offer: { type: "RENT", priceInr: "1000", period: "WEEK", depositInr: "2000" },
      });
      expect(updated.offer).toEqual({ type: "RENT", priceInr: "1000", period: "WEEK", depositInr: "2000" });
      await tx.goodsListing.update({
        where: { id: created.id },
        data: { categoryDetails: { category: "CARS", schemaVersion: 1, attributes: { registrationNumber: "private" } } },
      });
      await expect(repository.find(ownerId, created.id)).rejects.toThrow();
      await tx.goodsListing.update({ where: { id: created.id }, data: { categoryDetails: input.categoryDetails } });
      await repository.remove(ownerId, created.id);
      await expect(repository.find(ownerId, created.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      const audit = await tx.auditLog.findMany({ where: { entityType: "GOODS_LISTING", entityId: created.id } });
      expect(audit.map((item) => item.action).sort()).toEqual([
        "GOODS_DRAFT_CREATED", "GOODS_DRAFT_DELETED", "GOODS_DRAFT_UPDATED",
      ]);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await client.$disconnect();
  }
});
