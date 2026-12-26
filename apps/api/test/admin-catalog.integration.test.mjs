import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminCatalogRepository } from "@/admin/repositories/prisma-admin-catalog.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "enforces scoped catalog permissions and transactional updates",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const sellerId = randomUUID();
    const sessionId = randomUUID();
    const cityGrantId = randomUUID();
    const globalGrantId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback catalog fixtures");
    const locality = {
      countryCode: "IN",
      stateCode: "PB",
      cityName: "Pathankot",
      name: "Synthetic",
      slug: `test-${randomUUID()}`,
      aliases: ["Alternate"],
      postalCode: null,
      isActive: true,
    };
    const propertyType = {
      name: "Synthetic",
      slug: `test-${randomUUID()}`,
      sortOrder: 10,
      isActive: true,
      purposes: ["SALE", "RENT"],
    };
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')`;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${cityGrantId}::uuid, ${adminId}::uuid, 'CONFIGURATION', 'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;
          const withSavepoint = async (fn, transaction = tx) => {
            await tx.$executeRaw`SAVEPOINT catalog_operation`;
            try {
              const result = await fn(transaction);
              await tx.$executeRaw`RELEASE SAVEPOINT catalog_operation`;
              return result;
            } catch (error) {
              await tx.$executeRaw`ROLLBACK TO SAVEPOINT catalog_operation`;
              await tx.$executeRaw`RELEASE SAVEPOINT catalog_operation`;
              throw error;
            }
          };
          const repository = new PrismaAdminCatalogRepository({
            client: { $transaction: withSavepoint, $queryRaw: (...args) => tx.$queryRaw(...args) },
          });
          const allPages = async (fetch) => {
            const items = [];
            for (let page = 1; page <= 10_000; page++) {
              const rows = await fetch({ page, pageSize: 50 });
              items.push(...rows.slice(0, 50));
              if (rows.length <= 50) return items;
            }
            throw new Error("Catalog exceeded pagination limit");
          };
          await expect(repository.createPropertyType(principal, propertyType)).rejects.toMatchObject({
            code: "FORBIDDEN",
          });
          await expect(
            repository.createLocality(principal, { ...locality, cityName: "Amritsar" }),
          ).rejects.toMatchObject({ code: "FORBIDDEN" });
          const createdLocality = await repository.createLocality(principal, locality);
          const otherCityId = randomUUID();
          await tx.locality.create({
            data: {
              ...locality,
              id: otherCityId,
              cityName: "Amritsar",
              slug: `test-${randomUUID()}`,
            },
          });
          await expect(repository.createLocality(principal, locality)).rejects.toMatchObject({ code: "CONFLICT" });
          const visibleLocalities = await allPages((query) => repository.listLocalities(principal, query));
          expect(visibleLocalities.map((row) => row.id)).toContain(createdLocality.id);
          expect(visibleLocalities.map((row) => row.id)).not.toContain(otherCityId);
          await expect(
            repository.updateLocality(principal, otherCityId, { name: "Out of scope" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          const editedLocality = await repository.updateLocality(principal, createdLocality.id, {
            aliases: ["Revised"],
            postalCode: "145001",
            isActive: false,
          });
          expect(editedLocality).toMatchObject({ aliases: ["Revised"], postalCode: "145001", isActive: false });
          expect(
            (await repository.updateLocality(principal, createdLocality.id, { postalCode: null })).postalCode,
          ).toBeNull();
          await tx.locality.update({
            where: { id: createdLocality.id },
            data: { aliases: { invalid: true } },
          });
          await expect(
            repository.updateLocality(principal, createdLocality.id, { name: "Must roll back" }),
          ).rejects.toThrow();
          expect((await tx.locality.findUniqueOrThrow({ where: { id: createdLocality.id } })).name).toBe("Synthetic");
          await tx.locality.update({
            where: { id: createdLocality.id },
            data: { aliases: ["Revised"] },
          });
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${globalGrantId}::uuid, ${adminId}::uuid, 'CONFIGURATION', 'GLOBAL', ${adminId}::uuid)
      `;
          const createdType = await repository.createPropertyType(principal, propertyType);
          const auditError = new Error("audit unavailable");
          const auditFailureTx = {
            $queryRaw: (...args) => tx.$queryRaw(...args),
            propertyTypePurpose: tx.propertyTypePurpose,
            auditLog: {
              create: async () => {
                throw auditError;
              },
            },
          };
          const failingRepository = new PrismaAdminCatalogRepository({
            client: { $transaction: (fn) => withSavepoint(fn, auditFailureTx) },
          });
          const failedSlug = `test-${randomUUID()}`;
          await expect(
            failingRepository.createPropertyType(principal, { ...propertyType, slug: failedSlug }),
          ).rejects.toBe(auditError);
          expect(await tx.propertyType.findUnique({ where: { slug: failedSlug } })).toBeNull();
          await expect(repository.createPropertyType(principal, propertyType)).rejects.toMatchObject({
            code: "CONFLICT",
          });
          expect(
            (await allPages((query) => repository.listPropertyTypes(principal, query))).map((row) => row.id),
          ).toContain(createdType.id);
          await tx.$executeRaw`
        INSERT INTO "listings" ("id", "seller_user_id", "title", "slug", "description", "purpose",
          "property_type_id", "country_code", "country_name", "state_code", "state_name", "city_name",
          "price_type", "updated_at")
        VALUES (${randomUUID()}::uuid, ${sellerId}::uuid, 'Synthetic', ${randomUUID()}, '', 'SALE',
          ${createdType.id}::uuid, 'IN', 'India', 'PB', 'Punjab', 'Pathankot', 'TOTAL', statement_timestamp())
      `;
          await expect(
            repository.updatePropertyType(principal, createdType.id, {
              name: "Must roll back",
              purposes: ["RENT"],
            }),
          ).rejects.toMatchObject({ code: "CONFLICT" });
          expect((await tx.propertyType.findUniqueOrThrow({ where: { id: createdType.id } })).name).toBe("Synthetic");
          expect(await tx.propertyTypePurpose.findMany({ where: { propertyTypeId: createdType.id } })).toHaveLength(2);
          const updated = await repository.updatePropertyType(principal, createdType.id, {
            purposes: ["SALE", "PG"],
            isActive: false,
          });
          expect(updated.purposes).toEqual(["PG", "SALE"]);
          expect(updated.isActive).toBe(false);
          const audits = await tx.auditLog.findMany({ where: { actorUserId: adminId } });
          expect(audits.map((entry) => entry.action)).toEqual(
            expect.arrayContaining([
              "ADMIN_LOCALITY_CREATED",
              "ADMIN_LOCALITY_UPDATED",
              "ADMIN_PROPERTY_TYPE_CREATED",
              "ADMIN_PROPERTY_TYPE_UPDATED",
            ]),
          );
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "user_id" = ${adminId}::uuid AND "permission" = 'CONFIGURATION'
      `;
          await expect(
            repository.updateLocality(principal, createdLocality.id, { name: "No access" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.updatePropertyType(principal, createdType.id, { isActive: true }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(await repository.listPropertyTypes(principal, { page: 1, pageSize: 50 })).toEqual([]);
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = NULL WHERE "id" = ${cityGrantId}::uuid
      `;
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = statement_timestamp() WHERE "id" = ${sessionId}::uuid
      `;
          await expect(
            repository.createLocality(principal, { ...locality, slug: `test-${randomUUID()}` }),
          ).rejects.toMatchObject({ code: "FORBIDDEN" });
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
