import "reflect-metadata";
import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { createPrismaClient } from "@repo/db";
import { PrismaListingDraftsRepository } from "@/listings/repositories/prisma-listing-drafts.repository.js";

const databaseUrl = process.env.LISTING_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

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
          await expect(repository.create(customerId, base)).rejects.toBeInstanceOf(
            ForbiddenException,
          );
          await expect(repository.create(adminId, base)).rejects.toBeInstanceOf(ForbiddenException);
          await expect(
            repository.create(ownerId, { ...base, propertyTypeId: inactiveTypeId }),
          ).rejects.toBeInstanceOf(BadRequestException);
          await expect(
            repository.create(ownerId, { ...base, purpose: "RENT" }),
          ).rejects.toBeInstanceOf(BadRequestException);
          await expect(
            repository.create(ownerId, { ...base, cityName: "No Such City" }),
          ).rejects.toBeInstanceOf(BadRequestException);
          await expect(
            repository.create(ownerId, { ...base, localityId: otherLocalityId }),
          ).rejects.toBeInstanceOf(BadRequestException);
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
          await expect(repository.find(dealerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(
            repository.update(dealerId, draft.id, { title: "Not mine" }),
          ).rejects.toBeInstanceOf(NotFoundException);
          await expect(
            repository.update(ownerId, draft.id, { areaValue: "100" }),
          ).rejects.toBeInstanceOf(BadRequestException);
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
          await tx.locality.update({ where: { id: localityId }, data: { isActive: false } });
          await expect(
            repository.update(ownerId, draft.id, { title: "Inactive locality" }),
          ).rejects.toBeInstanceOf(BadRequestException);
          await tx.locality.update({ where: { id: localityId }, data: { isActive: true } });
          await expect(
            repository.update(ownerId, draft.id, { cityName: "Amritsar" }),
          ).rejects.toBeInstanceOf(BadRequestException);
          expect((await tx.listing.findUniqueOrThrow({ where: { id: draft.id } })).cityName).toBe(
            "Pathankot",
          );
          expect(await repository.findDetails(ownerId, draft.id)).toBeNull();
          await expect(repository.findDetails(dealerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(
            repository.updateDetails(dealerId, draft.id, { parking: true }),
          ).rejects.toBeInstanceOf(NotFoundException);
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
          ]);
          expect(JSON.stringify(audits.map((entry) => entry.metadata))).not.toContain(
            "9223372036854775807",
          );
          await expect(repository.remove(dealerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(repository.remove(customerId, draft.id)).rejects.toBeInstanceOf(
            ForbiddenException,
          );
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
          await expect(repository.remove(ownerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          expect(await tx.auditLog.count({
            where: { entityId: draft.id, action: "LISTING_DRAFT_DELETED" },
          })).toBe(1);
          await expect(repository.find(ownerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(repository.findDetails(ownerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(
            repository.update(ownerId, draft.id, { title: "Deleted" }),
          ).rejects.toBeInstanceOf(NotFoundException);
          await expect(
            repository.updateDetails(ownerId, draft.id, { parking: true }),
          ).rejects.toBeInstanceOf(NotFoundException);
          await tx.listing.update({ where: { id: draft.id }, data: { deletedAt: null } });
          await tx.listing.update({ where: { id: draft.id }, data: { status: "PUBLISHED" } });
          await expect(repository.remove(ownerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(repository.find(ownerId, draft.id)).rejects.toBeInstanceOf(
            NotFoundException,
          );
          await expect(
            repository.update(ownerId, draft.id, { title: "No edit" }),
          ).rejects.toBeInstanceOf(NotFoundException);
          await expect(
            repository.updateDetails(ownerId, draft.id, { parking: true }),
          ).rejects.toBeInstanceOf(NotFoundException);
          expect((await repository.list(ownerId, 1, 20)).map((row) => row.id)).not.toContain(
            draft.id,
          );
          await tx.user.update({ where: { id: ownerId }, data: { status: "SUSPENDED" } });
          await expect(repository.list(ownerId, 1, 20)).rejects.toBeInstanceOf(
            UnauthorizedException,
          );
          await tx.user.update({ where: { id: ownerId }, data: { status: "ACTIVE" } });
          await tx.$executeRaw`DELETE FROM "user_roles" WHERE "user_id" = ${ownerId}::uuid AND "role" = 'OWNER'`;
          await expect(repository.list(ownerId, 1, 20)).rejects.toBeInstanceOf(ForbiddenException);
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
