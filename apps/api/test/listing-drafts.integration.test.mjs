import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { createPrismaClient } from "@repo/db";
import { PrismaListingDraftsRepository } from "@/listings/repositories/prisma-listing-drafts.repository.js";

const databaseUrl = process.env.LISTING_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;
const expectListingError = (operation, code) =>
  expect(operation).rejects.toMatchObject({ code });

databaseTest(
  "keeps drafts owner-scoped and validates active catalog references",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const ownerId = randomUUID();
    const dealerId = randomUUID();
    const customerId = randomUUID();
    const adminId = randomUUID();
    const typeId = randomUUID();
    const inactiveTypeId = randomUUID();
    const localityId = randomUUID();
    const otherLocalityId = randomUUID();
    const rollback = new Error("rollback test fixtures");
    const base = {
      title: "Synthetic property",
      description: "Private draft",
      purpose: "SALE",
      propertyTypeId: typeId,
      countryCode: "IN",
      stateCode: "PB",
      cityName: "Pathankot",
      localityId,
      price: "9223372036854775807",
      priceType: "TOTAL",
    };
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${ownerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${dealerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${customerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${ownerId}::uuid, 'OWNER'), (${dealerId}::uuid, 'DEALER'),
          (${adminId}::uuid, 'ADMIN')
      `;
          await tx.$executeRaw`
        INSERT INTO "property_types" ("id", "name", "slug", "is_active", "updated_at")
        VALUES (${typeId}::uuid, 'Synthetic Plot', ${`test-${typeId}`}, true, statement_timestamp()),
          (${inactiveTypeId}::uuid, 'Inactive Plot', ${`test-${inactiveTypeId}`}, false, statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "property_type_purposes" ("property_type_id", "purpose")
        VALUES (${typeId}::uuid, 'SALE'), (${inactiveTypeId}::uuid, 'SALE')
      `;
          await tx.$executeRaw`
        INSERT INTO "localities" ("id", "country_code", "state_code", "city_name", "name", "slug", "updated_at")
        VALUES (${localityId}::uuid, 'IN', 'PB', 'Pathankot', 'Synthetic Locality', ${`test-${localityId}`}, statement_timestamp()),
          (${otherLocalityId}::uuid, 'IN', 'PB', 'Amritsar', 'Other Locality', ${`test-${otherLocalityId}`}, statement_timestamp())
      `;
          const repository = new PrismaListingDraftsRepository({
            client: {
              $transaction: (callback) => callback(tx),
              propertyType: tx.propertyType,
              locality: tx.locality,
            },
          });
          const propertyTypes = await repository.listPropertyTypes({
            purpose: "SALE",
            page: 1,
            pageSize: 50,
          });
          expect(propertyTypes.map((row) => row.id)).toContain(typeId);
          expect(propertyTypes.map((row) => row.id)).not.toContain(inactiveTypeId);
          const localities = await repository.listLocalities({
            countryCode: "IN",
            stateCode: "PB",
            cityName: "pathankot",
            page: 1,
            pageSize: 50,
          });
          expect(localities.map((row) => row.id)).toContain(localityId);
          expect(localities.map((row) => row.id)).not.toContain(otherLocalityId);
          await expectListingError(repository.create(customerId, base), "CAPABILITY_REQUIRED");
          await expectListingError(repository.create(adminId, base), "CAPABILITY_REQUIRED");
          await expectListingError(
            repository.create(ownerId, { ...base, propertyTypeId: inactiveTypeId }),
            "INVALID_INPUT",
          );
          await expectListingError(
            repository.create(ownerId, { ...base, purpose: "RENT" }),
            "INVALID_INPUT",
          );
          await expectListingError(
            repository.create(ownerId, { ...base, cityName: "No Such City" }),
            "INVALID_INPUT",
          );
          await expectListingError(
            repository.create(ownerId, { ...base, localityId: otherLocalityId }),
            "INVALID_INPUT",
          );
          const draft = await repository.create(ownerId, base);
          expect(draft.status).toBe("DRAFT");
          expect(draft.price).toBe(9223372036854775807n);
          expect(draft.cityName).toBe("Pathankot");
          expect(draft.countryName).toBe("India");
          const dealerDraft = await repository.create(dealerId, { ...base, price: null });
          expect(dealerDraft.price).toBeNull();
          expect((await repository.list(ownerId, 1, 20)).map((row) => row.id)).toContain(draft.id);
          expect((await repository.list(ownerId, 1, 20)).map((row) => row.id)).not.toContain(
            dealerDraft.id,
          );
          expect((await repository.list(dealerId, 1, 20)).map((row) => row.id)).not.toContain(
            draft.id,
          );
          await expectListingError(repository.find(dealerId, draft.id), "NOT_FOUND");
          await expectListingError(
            repository.update(dealerId, draft.id, { title: "Not mine" }),
            "NOT_FOUND",
          );
          await expectListingError(
            repository.update(ownerId, draft.id, { areaValue: "100" }),
            "INVALID_INPUT",
          );
          await tx.listing.update({ where: { id: draft.id }, data: { areaSqmNormalized: "99.5" } });
          const updated = await repository.update(ownerId, draft.id, {
            title: "Updated draft",
            price: "0",
            areaValue: "100.25",
            areaUnit: "MARLA",
          });
          expect(updated.slug).toBe(draft.slug);
          expect(updated.price).toBe(0n);
          expect(updated.areaValue.toString()).toBe("100.25");
          expect(
            (await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).areaSqmNormalized,
          ).toBeNull();
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).duplicateMatchRevision).toBe(1);
          await repository.update(ownerId, draft.id, { price: "1" });
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).duplicateMatchRevision).toBe(1);
          await tx.locality.update({ where: { id: localityId }, data: { isActive: false } });
          await expectListingError(
            repository.update(ownerId, draft.id, { title: "Inactive locality" }),
            "INVALID_INPUT",
          );
          await tx.locality.update({ where: { id: localityId }, data: { isActive: true } });
          await expectListingError(
            repository.update(ownerId, draft.id, { cityName: "Amritsar" }),
            "INVALID_INPUT",
          );
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).cityName).toBe(
            "Pathankot",
          );
          expect(await repository.findDetails(ownerId, draft.id)).toBeNull();
          await expectListingError(repository.findDetails(dealerId, draft.id), "NOT_FOUND");
          await expectListingError(
            repository.updateDetails(dealerId, draft.id, { parking: true }),
            "NOT_FOUND",
          );
          await tx.listing.update({
            where: { id: draft.id },
            data: { updatedAt: new Date("2020-01-01T00:00:00.000Z") },
          });
          const details = await repository.updateDetails(ownerId, draft.id, {
            availabilityDate: "2028-02-29",
            depositAmountInr: "9223372036854775807",
            maintenanceAmountInr: "0",
            pgSharingCapacity: 2,
            pgMeals: "OPTIONAL",
            parking: false,
          });
          expect(details.depositAmountInr).toBe(9223372036854775807n);
          expect(details.maintenanceAmountInr).toBe(0n);
          expect(details.availabilityDate.toISOString()).toBe("2028-02-29T00:00:00.000Z");
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).updatedAt.getTime())
            .toBeGreaterThan(new Date("2020-01-01T00:00:00.000Z").getTime());
          const editedDetails = await repository.updateDetails(ownerId, draft.id, {
            depositAmountInr: null,
            pgSharingCapacity: 3,
          });
          expect(editedDetails.depositAmountInr).toBeNull();
          expect(editedDetails.pgSharingCapacity).toBe(3);
          expect(editedDetails.pgMeals).toBe("OPTIONAL");
          expect(editedDetails.parking).toBe(false);
          expect((await repository.findDetails(ownerId, draft.id)).pgSharingCapacity).toBe(3);
          const audits = await tx.auditLog.findMany({ where: { entityId: draft.id } });
          expect(audits.map((entry) => entry.action).sort()).toEqual([
            "LISTING_DETAILS_UPDATED",
            "LISTING_DETAILS_UPDATED",
            "LISTING_DRAFT_CREATED",
            "LISTING_DRAFT_UPDATED",
            "LISTING_DRAFT_UPDATED",
          ]);
          const draftAudits = audits.filter((entry) => entry.action === "LISTING_DRAFT_UPDATED");
          expect(draftAudits.map((entry) => entry.metadata.duplicateMatchingFieldsChanged)).toEqual(
            expect.arrayContaining([["title", "areaValue", "areaSqmNormalized", "areaUnit"], []]),
          );
          expect(JSON.stringify(audits.map((entry) => entry.metadata))).not.toContain(
            "9223372036854775807",
          );
          await expectListingError(repository.remove(dealerId, draft.id), "NOT_FOUND");
          await expectListingError(repository.remove(customerId, draft.id), "CAPABILITY_REQUIRED");
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).deletedAt)
            .toBeNull();
          expect(await tx.auditLog.count({
            where: { entityId: draft.id, action: "LISTING_DRAFT_DELETED" },
          })).toBe(0);
          await repository.remove(ownerId, draft.id);
          const deleted = await tx.listing.findUniqueOrThrow({ where: { id: draft.id } });
          expect(deleted.deletedAt).toBeInstanceOf(Date);
          expect(deleted.status).toBe("DRAFT");
          expect(await tx.propertyDetails.findUnique({ where: { listingId: draft.id } }))
            .not.toBeNull();
          expect(await tx.auditLog.count({
            where: { entityId: draft.id, actorUserId: ownerId, action: "LISTING_DRAFT_DELETED" },
          })).toBe(1);
          expect((await repository.list(ownerId, 1, 20)).map((row) => row.id)).not.toContain(
            draft.id,
          );
          await expectListingError(repository.remove(ownerId, draft.id), "NOT_FOUND");
          expect(await tx.auditLog.count({
            where: { entityId: draft.id, action: "LISTING_DRAFT_DELETED" },
          })).toBe(1);
          await expectListingError(repository.find(ownerId, draft.id), "NOT_FOUND");
          await expectListingError(repository.findDetails(ownerId, draft.id), "NOT_FOUND");
          await expectListingError(
            repository.update(ownerId, draft.id, { title: "Deleted" }),
            "NOT_FOUND",
          );
          await expectListingError(
            repository.updateDetails(ownerId, draft.id, { parking: true }),
            "NOT_FOUND",
          );
          await tx.listing.update({ where: { id: draft.id }, data: { deletedAt: null } });
          await tx.listing.update({ where: { id: draft.id }, data: { status: "PUBLISHED" } });
          await expectListingError(repository.remove(ownerId, draft.id), "NOT_FOUND");
          await expectListingError(repository.find(ownerId, draft.id), "NOT_FOUND");
          await expectListingError(
            repository.update(ownerId, draft.id, { title: "No edit" }),
            "NOT_FOUND",
          );
          await expectListingError(
            repository.updateDetails(ownerId, draft.id, { parking: true }),
            "NOT_FOUND",
          );
          expect((await repository.list(ownerId, 1, 20)).map((row) => row.id)).not.toContain(
            draft.id,
          );
          await tx.user.update({ where: { id: ownerId }, data: { status: "SUSPENDED" } });
          await expectListingError(repository.list(ownerId, 1, 20), "SESSION_INVALID");
          await tx.user.update({ where: { id: ownerId }, data: { status: "ACTIVE" } });
          await tx.$executeRaw`DELETE FROM "user_roles" WHERE "user_id" = ${ownerId}::uuid AND "role" = 'OWNER'`;
          await expectListingError(repository.list(ownerId, 1, 20), "CAPABILITY_REQUIRED");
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
