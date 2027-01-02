import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { GoodsDiscoveryRepository } from "@/goods/goods-discovery.repository.js";
import { GoodsDuplicatesRepository } from "@/goods/goods-duplicates.repository.js";
import { GoodsLifecycleRepository } from "@/goods/goods-lifecycle.repository.js";

const databaseUrl = process.env.GOODS_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "checks scoped moderation and current seller eligibility before publication",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const sellerId = randomUUID();
    const sessionId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback goods moderation fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "phone_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), NULL, statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${adminId}::uuid, 'ADMIN'), (${sellerId}::uuid, 'OWNER')
      `;
          await tx.$executeRaw`
        INSERT INTO "user_profiles" ("user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at")
        VALUES (${sellerId}::uuid, ${`test-${sellerId}`}, 'Synthetic Seller', 'IN', 'India',
          'PB', 'Punjab', 'Pathankot', statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'LISTING_MODERATION',
          'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;
          const listing = await tx.goodsListing.create({
            data: {
              sellerUserId: sellerId,
              title: "Synthetic goods",
              description: "Synthetic goods for moderation.",
              condition: "Used",
              categoryDetails: { category: "CARS", schemaVersion: 1, attributes: {} },
              offer: { type: "SALE", askingPriceInr: "1000" },
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Pathankot",
              status: "PENDING_REVIEW",
            },
          });
          const outside = await tx.goodsListing.create({
            data: {
              sellerUserId: sellerId,
              title: "Outside scope",
              description: "Synthetic goods outside the scope.",
              condition: "Used",
              categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: {} },
              offer: { type: "SALE", askingPriceInr: "1000" },
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Amritsar",
              status: "PENDING_REVIEW",
            },
          });
          const repository = new GoodsDiscoveryRepository({
            client: { $transaction: (callback) => callback(tx), $queryRaw: (...args) => tx.$queryRaw(...args) },
          });
          await expect(repository.decide(principal, outside.id, { status: "PUBLISHED" })).rejects.toMatchObject({
            code: "NOT_FOUND",
          });
          await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: null } });
          await expect(repository.decide(principal, listing.id, { status: "PUBLISHED" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: new Date() } });
          await tx.userRole.deleteMany({ where: { userId: sellerId, role: "OWNER" } });
          await expect(repository.decide(principal, listing.id, { status: "PUBLISHED" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await tx.userRole.create({ data: { userId: sellerId, role: "OWNER" } });
          expect((await repository.decide(principal, listing.id, { status: "PUBLISHED" })).status).toBe("PUBLISHED");
          const published = await tx.goodsListing.findUniqueOrThrow({ where: { id: listing.id } });
          expect(published.expiresAt.getTime() - published.updatedAt.getTime()).toBe(90 * 86400000);
          expect((await repository.getPublic(listing.id)).id).toBe(listing.id);
          await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: null } });
          await expect(repository.getPublic(listing.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.goodsListing.update({ where: { id: outside.id }, data: { cityName: "Pathankot" } });
          expect((await repository.decide(principal, outside.id, { status: "REJECTED", reason: "test" })).status).toBe(
            "REJECTED",
          );
          expect(
            await tx.auditLog.count({ where: { entityId: listing.id, action: "ADMIN_GOODS_LISTING_DECISION" } }),
          ).toBe(1);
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

databaseTest(
  "reviews scoped goods duplicate suggestions without changing listings",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const sellerId = randomUUID();
    const sessionId = randomUUID();
    const city = `test-${randomUUID()}`;
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback goods duplicate fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${adminId}::uuid, 'ADMIN'), (${sellerId}::uuid, 'OWNER')
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'LISTING_MODERATION',
          'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid)
      `;
          const base = {
            sellerUserId: sellerId,
            title: "Synthetic    Car",
            description: "Synthetic matching item.",
            condition: "Used",
            categoryDetails: { category: "CARS", schemaVersion: 1, attributes: {} },
            offer: { type: "SALE", askingPriceInr: "1000" },
            countryCode: "IN",
            countryName: "India",
            stateCode: "PB",
            stateName: "Punjab",
            cityName: city,
          };
          const source = await tx.goodsListing.create({ data: { ...base, status: "PENDING_REVIEW" } });
          const match = await tx.goodsListing.create({
            data: { ...base, title: "synthetic car", status: "PUBLISHED", expiresAt: new Date(Date.now() + 86400000) },
          });
          await tx.goodsListing.create({ data: { ...base, status: "DRAFT" } });
          await tx.goodsListing.create({ data: { ...base, status: "PUBLISHED", cityName: "Outside" } });
          await tx.goodsListing.create({ data: { ...base, status: "PENDING_REVIEW", cityName: "Outside" } });
          await tx.goodsListing.create({
            data: {
              ...base,
              status: "PUBLISHED",
              offer: { type: "RENT", priceInr: "100", period: "DAY" },
            },
          });
          const repository = new GoodsDuplicatesRepository({
            client: { $transaction: (callback) => callback(tx), $queryRaw: (...args) => tx.$queryRaw(...args) },
          });
          const list = () => repository.list(principal, { page: 1, pageSize: 20 });
          const first = await list();
          expect(first.items).toHaveLength(1);
          expect(first.items[0]).toMatchObject({
            source: { id: source.id },
            candidate: { id: match.id },
            sameSeller: true,
          });
          const nearMatch = await tx.goodsListing.create({
            data: {
              ...base,
              title: "Blue synthetic car",
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          const unrelated = await tx.goodsListing.create({
            data: {
              ...base,
              title: "Synthetic bicycle",
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          const candidateIds = (await list()).items.map((item) => item.candidate.id);
          expect(candidateIds).toContain(nearMatch.id);
          expect(candidateIds).not.toContain(unrelated.id);
          const nearPair = (await list()).items.find((item) => item.candidate.id === nearMatch.id);
          await repository.resolve(principal, {
            sourceId: nearPair.source.id,
            candidateId: nearPair.candidate.id,
            sourceUpdatedAt: nearPair.source.updatedAt,
            candidateUpdatedAt: nearPair.candidate.updatedAt,
            sourceRevision: nearPair.source.revision,
            candidateRevision: nearPair.candidate.revision,
            outcome: "DIFFERENT_ITEMS",
            reason: "Synthetic assessment",
          });
          expect((await list()).items.map((item) => item.candidate.id)).not.toContain(nearMatch.id);
          await tx.goodsListing.deleteMany({ where: { id: { in: [nearMatch.id, unrelated.id] } } });
          const pair = first.items[0];
          const decision = {
            sourceId: pair.source.id,
            candidateId: pair.candidate.id,
            sourceUpdatedAt: pair.source.updatedAt,
            candidateUpdatedAt: pair.candidate.updatedAt,
            sourceRevision: pair.source.revision,
            candidateRevision: pair.candidate.revision,
            outcome: "SAME_ITEM",
            reason: "Synthetic assessment",
          };
          await expect(repository.list({ userId: sellerId }, { page: 1, pageSize: 20 })).rejects.toThrow();
          await tx.$executeRaw`UPDATE "goods_listings" SET "updated_at" = "updated_at" + interval '1 microsecond' WHERE "id" = ${match.id}::uuid`;
          await expect(repository.resolve(principal, decision)).rejects.toMatchObject({ code: "CONFLICT" });
          const current = (await list()).items[0];
          const updatedDecision = { ...decision, candidateUpdatedAt: current.candidate.updatedAt };
          const result = await repository.resolve(principal, updatedDecision);
          expect((await list()).items).toHaveLength(0);
          await expect(repository.resolve(principal, updatedDecision)).rejects.toMatchObject({ code: "CONFLICT" });
          expect((await tx.goodsListing.findUniqueOrThrow({ where: { id: source.id } })).status).toBe("PENDING_REVIEW");
          expect((await tx.goodsListing.findUniqueOrThrow({ where: { id: match.id } })).status).toBe("PUBLISHED");
          expect(
            await tx.auditLog.count({ where: { entityId: result.id, action: "ADMIN_GOODS_DUPLICATE_REVIEWED" } }),
          ).toBe(1);
          await tx.$executeRaw`UPDATE "goods_listings" SET "duplicate_match_revision" = "duplicate_match_revision" + 1 WHERE "id" = ${source.id}::uuid`;
          const afterChange = (await list()).items;
          expect(afterChange).toHaveLength(1);
          await expect(repository.resolve(principal, updatedDecision)).rejects.toMatchObject({ code: "CONFLICT" });
          const freshDecision = {
            ...updatedDecision,
            sourceUpdatedAt: afterChange[0].source.updatedAt,
            sourceRevision: afterChange[0].source.revision,
          };
          await tx.adminAccessScope.deleteMany({ where: { userId: adminId } });
          expect((await list()).items).toHaveLength(0);
          await expect(repository.resolve(principal, freshDecision)).rejects.toMatchObject({ code: "CONFLICT" });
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

databaseTest(
  "filters eligible public goods by keyword, price, make or brand, and vehicle year",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const sellerId = randomUUID();
    const city = `test-${randomUUID()}`;
    const paginationCity = `test-${randomUUID()}`;
    const rollback = new Error("rollback goods search fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "phone_verified_at", "updated_at")
        VALUES (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${sellerId}::uuid, 'OWNER')`;
          await tx.$executeRaw`
        INSERT INTO "user_profiles" ("user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at")
        VALUES (${sellerId}::uuid, ${`test-${sellerId}`}, 'Synthetic Seller', 'IN', 'India',
          'PB', 'Punjab', ${city}, statement_timestamp())
      `;
          const base = {
            sellerUserId: sellerId,
            title: "Search fixture",
            description: "Synthetic goods search fixture.",
            condition: "Used",
            countryCode: "IN",
            countryName: "India",
            stateCode: "PB",
            stateName: "Punjab",
            cityName: city,
            status: "PUBLISHED",
            expiresAt: new Date(Date.now() + 86400000),
          };
          const car = await tx.goodsListing.create({
            data: {
              ...base,
              title: "Compact car 50%_off\\stock",
              categoryDetails: {
                category: "CARS",
                schemaVersion: 1,
                attributes: {
                  make: "Example",
                  model: "Hatch",
                  powerType: "Petrol",
                  year: 2018,
                  mileageKm: 12000,
                },
              },
              offer: { type: "SALE", askingPriceInr: "1000" },
            },
          });
          const tools = await tx.goodsListing.create({
            data: {
              ...base,
              description: "Portable drill and tool set for synthetic testing.",
              condition: "New",
              categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: { brand: "Example" } },
              offer: { type: "RENT", priceInr: "100", period: "DAY" },
            },
          });
          await tx.goodsListing.create({
            data: {
              ...base,
              status: "PAUSED",
              title: "Compact car 50%_off\\stock",
              categoryDetails: { category: "CARS", schemaVersion: 1, attributes: { make: "Example", year: 2018 } },
              offer: { type: "SALE", askingPriceInr: "1000" },
            },
          });
          const repository = new GoodsDiscoveryRepository({
            client: { $queryRaw: (...args) => tx.$queryRaw(...args) },
          });
          const ids = async (filters) =>
            (
              await repository.listPublic({
                page: 1,
                pageSize: 20,
                cityName: city,
                sort: "NEWEST",
                ...filters,
              })
            ).items.map((item) => item.id);
          expect(await ids({ q: "COMPACT CAR" })).toEqual([car.id]);
          expect(await ids({ q: "PORTABLE DRILL" })).toEqual([tools.id]);
          for (const q of ["%", "_", "\\", "50%_off\\stock"]) {
            expect(await ids({ q })).toEqual([car.id]);
          }
          expect(await ids({ q: "compact", offerType: "RENT" })).toEqual([]);
          expect(await ids({ q: "compact", category: "TOOLS" })).toEqual([]);
          expect(await ids({ makeOrBrand: "example" })).toEqual(expect.arrayContaining([car.id, tools.id]));
          expect(await ids({ makeOrBrand: "example" })).toHaveLength(2);
          expect(await ids({ minYear: 2018, maxYear: 2018 })).toEqual([car.id]);
          expect(await ids({ minYear: 2019 })).toEqual([]);
          expect(await ids({ minPriceInr: "100", maxPriceInr: "100" })).toEqual([tools.id]);
          expect(await ids({ offerType: "SALE", minPriceInr: "1000", maxPriceInr: "1000" })).toEqual([car.id]);
          expect(await ids({ makeOrBrand: "exam" })).toEqual([]);
          expect(await ids({ condition: "used" })).toEqual([car.id]);
          expect(await ids({ condition: "NEW" })).toEqual([tools.id]);
          expect(await ids({ model: "hatch" })).toEqual([car.id]);
          expect(await ids({ model: "hat" })).toEqual([]);
          expect(await ids({ powerType: "PETROL" })).toEqual([car.id]);
          expect(await ids({ rentalPeriod: "DAY" })).toEqual([tools.id]);
          expect(await ids({ rentalPeriod: "WEEK" })).toEqual([]);
          const zeroMileage = await tx.goodsListing.create({
            data: {
              ...base,
              categoryDetails: { category: "TRACTORS", schemaVersion: 1, attributes: { mileageKm: 0 } },
              offer: { type: "SALE", askingPriceInr: "1000" },
            },
          });
          await tx.goodsListing.create({
            data: {
              ...base,
              categoryDetails: { category: "CARS", schemaVersion: 1, attributes: {} },
              offer: { type: "SALE", askingPriceInr: "1000" },
            },
          });
          expect(await ids({ maxMileageKm: 12000 })).toEqual(expect.arrayContaining([car.id, zeroMileage.id]));
          expect(await ids({ maxMileageKm: 12000 })).toHaveLength(2);
          expect(await ids({ maxMileageKm: 11999 })).toEqual([zeroMileage.id]);
          expect(await ids({ maxMileageKm: 0 })).toEqual([zeroMileage.id]);
          const sameCreatedAt = new Date("2026-01-02T00:00:00.000Z");
          const paginationItems = [];
          for (const index of [1, 2, 3]) {
            paginationItems.push(
              await tx.goodsListing.create({
                data: {
                  ...base,
                  cityName: paginationCity,
                  title: `Pagination fixture ${index}`,
                  createdAt: sameCreatedAt,
                  categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: {} },
                  offer: { type: "SALE", askingPriceInr: "500" },
                },
              }),
            );
          }
          const expectedPaginationIds = paginationItems
            .map((item) => item.id)
            .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
            .reverse();
          for (const sort of ["NEWEST", "PRICE_ASC"]) {
            const firstPage = await repository.listPublic({
              page: 1,
              pageSize: 2,
              cityName: paginationCity,
              sort,
            });
            const secondPage = await repository.listPublic({
              page: 2,
              pageSize: 2,
              cityName: paginationCity,
              sort,
            });
            expect(firstPage).toMatchObject({ page: 1, pageSize: 2, hasMore: true });
            expect(secondPage).toMatchObject({ page: 2, pageSize: 2, hasMore: false });
            expect([...firstPage.items, ...secondPage.items].map((item) => item.id)).toEqual(expectedPaginationIds);
          }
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

databaseTest(
  "enforces owned goods lifecycle transitions, eligibility, visibility and audit",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const sellerId = randomUUID();
    const otherId = randomUUID();
    const city = `test-${randomUUID()}`;
    const rollback = new Error("rollback goods lifecycle fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "phone_verified_at", "updated_at")
        VALUES (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp()),
          (${otherId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${sellerId}::uuid, 'OWNER'), (${otherId}::uuid, 'DEALER')
      `;
          await tx.$executeRaw`
        INSERT INTO "user_profiles" ("user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at")
        VALUES (${sellerId}::uuid, ${`test-${sellerId}`}, 'Synthetic Seller', 'IN', 'India',
          'PB', 'Punjab', ${city}, statement_timestamp())
      `;
          const base = {
            sellerUserId: sellerId,
            title: "Synthetic goods",
            description: "Synthetic lifecycle test item.",
            condition: "Used",
            categoryDetails: { category: "TOOLS", schemaVersion: 1, attributes: {} },
            countryCode: "IN",
            countryName: "India",
            stateCode: "PB",
            stateName: "Punjab",
            cityName: city,
          };
          const sale = await tx.goodsListing.create({
            data: {
              ...base,
              offer: { type: "SALE", askingPriceInr: "1000" },
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          const rental = await tx.goodsListing.create({
            data: {
              ...base,
              offer: { type: "RENT", priceInr: "100", period: "DAY" },
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() + 86400000),
            },
          });
          const draft = await tx.goodsListing.create({
            data: { ...base, offer: { type: "SALE", askingPriceInr: "1000" }, status: "DRAFT" },
          });
          const prisma = {
            client: { $transaction: (callback) => callback(tx), $queryRaw: (...args) => tx.$queryRaw(...args) },
          };
          const lifecycle = new GoodsLifecycleRepository(prisma);
          const discovery = new GoodsDiscoveryRepository(prisma);
          const publicItems = async () =>
            (await discovery.listPublic({ page: 1, pageSize: 20, cityName: city, sort: "NEWEST" })).items;
          expect((await lifecycle.list(sellerId, 1, 20)).items).toHaveLength(2);
          expect((await lifecycle.list(otherId, 1, 20)).items).toHaveLength(0);
          await expect(lifecycle.transition(otherId, sale.id, { action: "PAUSE" })).rejects.toMatchObject({
            code: "NOT_FOUND",
          });
          await expect(lifecycle.transition(sellerId, draft.id, { action: "CONFIRM_AVAILABLE" })).rejects.toMatchObject(
            { code: "CONFLICT" },
          );
          await expect(lifecycle.transition(sellerId, sale.id, { action: "MARK_RENTED" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await expect(lifecycle.transition(sellerId, rental.id, { action: "MARK_SOLD" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          expect((await publicItems()).map((item) => item.id)).toContain(sale.id);
          expect((await lifecycle.transition(sellerId, sale.id, { action: "PAUSE" })).status).toBe("PAUSED");
          await expect(discovery.getPublic(sale.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect((await publicItems()).map((item) => item.id)).not.toContain(sale.id);
          await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: null } });
          await expect(lifecycle.transition(sellerId, sale.id, { action: "CONFIRM_AVAILABLE" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: new Date() } });
          await tx.userRole.deleteMany({ where: { userId: sellerId, role: "OWNER" } });
          await expect(lifecycle.transition(sellerId, sale.id, { action: "CONFIRM_AVAILABLE" })).rejects.toMatchObject({
            code: "CAPABILITY_REQUIRED",
          });
          await tx.userRole.create({ data: { userId: sellerId, role: "OWNER" } });
          expect((await lifecycle.transition(sellerId, sale.id, { action: "CONFIRM_AVAILABLE" })).status).toBe(
            "PUBLISHED",
          );
          expect((await discovery.getPublic(sale.id)).id).toBe(sale.id);
          expect((await lifecycle.transition(sellerId, sale.id, { action: "MARK_SOLD" })).status).toBe("SOLD");
          expect((await lifecycle.transition(sellerId, rental.id, { action: "PAUSE" })).status).toBe("PAUSED");
          expect((await lifecycle.transition(sellerId, rental.id, { action: "MARK_RENTED" })).status).toBe("RENTED");
          await expect(lifecycle.transition(sellerId, sale.id, { action: "CONFIRM_AVAILABLE" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await expect(discovery.getPublic(sale.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(discovery.getPublic(rental.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(await publicItems()).toHaveLength(0);
          expect(await tx.auditLog.count({ where: { entityId: sale.id, action: "GOODS_LIFECYCLE_CHANGED" } })).toBe(3);
          expect(await tx.auditLog.count({ where: { entityId: rental.id, action: "GOODS_LIFECYCLE_CHANGED" } })).toBe(
            2,
          );
          const expired = await tx.goodsListing.create({
            data: {
              ...base,
              offer: { type: "SALE", askingPriceInr: "1000" },
              status: "PUBLISHED",
              expiresAt: new Date(Date.now() - 86400000),
            },
          });
          await expect(discovery.getPublic(expired.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect((await publicItems()).map((item) => item.id)).not.toContain(expired.id);
          await expect(lifecycle.transition(sellerId, expired.id, { action: "PAUSE" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await expect(lifecycle.transition(sellerId, expired.id, { action: "RENEW" })).rejects.toMatchObject({
            code: "CONFLICT",
          });
          await tx.goodsListing.update({ where: { id: expired.id }, data: { status: "EXPIRED" } });
          expect(
            (await lifecycle.list(sellerId, 1, 20)).items.some(
              (item) => item.id === expired.id && item.status === "EXPIRED",
            ),
          ).toBe(true);
          await expect(lifecycle.transition(otherId, expired.id, { action: "RENEW" })).rejects.toMatchObject({
            code: "NOT_FOUND",
          });
          expect((await lifecycle.transition(sellerId, expired.id, { action: "RENEW" })).status).toBe("DRAFT");
          expect((await tx.goodsListing.findUniqueOrThrow({ where: { id: expired.id } })).expiresAt).toBeNull();
          expect(await tx.auditLog.count({ where: { entityId: expired.id, action: "GOODS_LIFECYCLE_CHANGED" } })).toBe(
            1,
          );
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
