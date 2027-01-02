import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaServicesRepository } from "@/services/repositories/prisma-services.repository.js";
import { ServicesService } from "@/services/services.service.js";

const databaseUrl = process.env.SERVICES_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "enforces provider ownership, identity gating, scoped moderation, and public eligibility",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const providerId = randomUUID();
    const otherProviderId = randomUUID();
    const adminId = randomUUID();
    const adminSessionId = randomUUID();
    const categoryId = randomUUID();
    const localityId = randomUUID();
    const otherLocalityId = randomUUID();
    const grantId = randomUUID();
    const configGrantId = randomUUID();
    const rollback = new Error("rollback provider service fixtures");
    let thrown;

    try {
      await client.$transaction(
        async (transaction) => {
          await transaction.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES
          (${providerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherProviderId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES
          (${providerId}::uuid, 'SERVICE_PROVIDER'),
          (${otherProviderId}::uuid, 'SERVICE_PROVIDER'),
          (${adminId}::uuid, 'ADMIN')
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_profiles" (
          "user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "business_name", "updated_at"
        ) VALUES
          (${providerId}::uuid, ${`provider-${providerId}`}, 'Provider One',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', 'Provider One Services', statement_timestamp()),
          (${otherProviderId}::uuid, ${`provider-${otherProviderId}`}, 'Provider Two',
            'IN', 'India', 'PB', 'Punjab', 'Amritsar', 'Provider Two Services', statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "localities" (
          "id", "country_code", "state_code", "city_name", "name", "slug", "updated_at"
        ) VALUES
          (${localityId}::uuid, 'IN', 'PB', 'Pathankot', 'Synthetic Locality', ${`locality-${localityId}`}, statement_timestamp()),
          (${otherLocalityId}::uuid, 'IN', 'PB', 'Amritsar', 'Synthetic Locality', ${`locality-${otherLocalityId}`}, statement_timestamp())
      `;
          await transaction.serviceCategory.create({
            data: {
              id: categoryId,
              name: "Synthetic category",
              slug: `service-${categoryId}`,
            },
          });
          await transaction.$executeRaw`
        INSERT INTO "user_verifications" ("id", "user_id", "verification_type", "status", "updated_at")
        VALUES (${randomUUID()}::uuid, ${providerId}::uuid, 'IDENTITY', 'VERIFIED', statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${adminSessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true,
          statement_timestamp() + INTERVAL '15 minutes')
      `;
          await transaction.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES
          (${grantId}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY',
            'IN', 'PB', 'Pathankot', ${adminId}::uuid),
          (${configGrantId}::uuid, ${adminId}::uuid, 'CONFIGURATION', 'GLOBAL',
            NULL, NULL, NULL, ${adminId}::uuid)
      `;

          const repository = new PrismaServicesRepository({
            client: {
              $transaction: (callback) => callback(transaction),
              $queryRaw: transaction.$queryRaw.bind(transaction),
              service: transaction.service,
              serviceCategory: transaction.serviceCategory,
              locality: transaction.locality,
              auditLog: transaction.auditLog,
            },
          });
          const pathankotAdmin = { userId: adminId, adminSessionId };
          const managedCategory = await repository.createCategory(pathankotAdmin, {
            name: "Managed synthetic category",
            slug: `managed-${categoryId}`,
            icon: null,
            isActive: true,
          });
          expect(
            (await repository.listAdminCategories(pathankotAdmin, 1, 200)).map((category) => category.id),
          ).toContain(managedCategory.id);
          expect(
            await repository.updateCategory(pathankotAdmin, managedCategory.id, {
              icon: null,
              isActive: false,
            }),
          ).toMatchObject({ icon: null, isActive: false });

          const createInput = {
            categoryId,
            title: "Synthetic service",
            description: "A service listing used for provider API integration tests.",
            priceType: "STARTING_AT",
            startingPrice: 1250,
            serviceArea: { localityIds: [localityId] },
          };

          const created = await repository.create(providerId, createInput);
          expect(created).toMatchObject({ status: "DRAFT", startingPrice: 1250 });
          await expect(repository.update(otherProviderId, created.id, { title: "Not owned" })).rejects.toMatchObject({
            code: "NOT_FOUND",
          });
          await expect(
            repository.create(providerId, { ...createInput, priceType: "QUOTE", startingPrice: 10 }),
          ).rejects.toMatchObject({ code: "INVALID_INPUT" });

          const submitted = await repository.submit(providerId, created.id);
          expect(submitted.status).toBe("PENDING_REVIEW");
          expect(
            (await repository.listForModeration(pathankotAdmin, { page: 1, pageSize: 20 })).map(
              (service) => service.id,
            ),
          ).toContain(created.id);
          expect((await repository.decide(pathankotAdmin, created.id, { status: "PUBLISHED" })).status).toBe(
            "PUBLISHED",
          );
          const publicService = await repository.getPublic(created.id);
          expect(publicService).toMatchObject({
            id: created.id,
            provider: { username: `provider-${providerId}` },
          });
          expect(publicService).not.toHaveProperty("providerUserId");

          const rejected = await repository.create(providerId, {
            ...createInput,
            title: "Service requiring revisions",
          });
          await repository.submit(providerId, rejected.id);
          await repository.decide(pathankotAdmin, rejected.id, {
            status: "REJECTED",
            reason: "Please clarify the service description.",
          });
          expect(
            (await repository.listForProvider(providerId, 1, 20)).find((service) => service.id === rejected.id)
              ?.moderationReason,
          ).toBe("Please clarify the service description.");

          const otherCity = await repository.create(otherProviderId, {
            ...createInput,
            title: "Amritsar service",
            serviceArea: { localityIds: [otherLocalityId] },
          });
          await expect(repository.submit(otherProviderId, otherCity.id)).rejects.toMatchObject({
            code: "INVALID_INPUT",
          });
          await transaction.$executeRaw`
        INSERT INTO "user_verifications" ("id", "user_id", "verification_type", "status", "updated_at")
        VALUES (${randomUUID()}::uuid, ${otherProviderId}::uuid, 'IDENTITY', 'VERIFIED', statement_timestamp())
      `;
          await repository.submit(otherProviderId, otherCity.id);
          expect(
            (await repository.listForModeration(pathankotAdmin, { page: 1, pageSize: 20 })).map(
              (service) => service.id,
            ),
          ).not.toContain(otherCity.id);
          await expect(repository.decide(pathankotAdmin, otherCity.id, { status: "PUBLISHED" })).rejects.toMatchObject({
            code: "NOT_FOUND",
          });

          const serviceOutsideProviderCity = await repository.create(otherProviderId, {
            ...createInput,
            title: "Pathankot service from an Amritsar provider",
          });
          await repository.submit(otherProviderId, serviceOutsideProviderCity.id);
          expect(
            (await repository.listForModeration(pathankotAdmin, { page: 1, pageSize: 20 })).map(
              (service) => service.id,
            ),
          ).toContain(serviceOutsideProviderCity.id);
          expect(
            (
              await repository.decide(pathankotAdmin, serviceOutsideProviderCity.id, {
                status: "PUBLISHED",
              })
            ).status,
          ).toBe("PUBLISHED");

          await transaction.$executeRaw`
            UPDATE "services" SET "created_at" = ${new Date("2026-01-02T00:00:00.000Z")}
            WHERE "id" IN (${created.id}::uuid, ${serviceOutsideProviderCity.id}::uuid)
          `;
          const services = new ServicesService(repository);
          const expectedServiceIds = [created.id, serviceOutsideProviderCity.id]
            .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0))
            .reverse();
          const firstServicePage = await services.listPublic({ page: 1, pageSize: 1, localityId });
          const secondServicePage = await services.listPublic({ page: 2, pageSize: 1, localityId });
          expect(firstServicePage).toMatchObject({ page: 1, pageSize: 1, hasMore: true });
          expect(secondServicePage).toMatchObject({ page: 2, pageSize: 1, hasMore: false });
          expect([...firstServicePage.items, ...secondServicePage.items].map((service) => service.id)).toEqual(
            expectedServiceIds,
          );
          expect((await services.listPublic({ page: 1, pageSize: 20, localityId: otherLocalityId })).items).toEqual([]);
          await transaction.locality.update({ where: { id: localityId }, data: { isActive: false } });
          expect((await services.listPublic({ page: 1, pageSize: 20, localityId })).items).toEqual([]);
          await transaction.locality.update({ where: { id: localityId }, data: { isActive: true } });

          const audits = await transaction.auditLog.findMany({
            where: {
              entityType: "SERVICE",
              entityId: { in: [created.id, rejected.id, serviceOutsideProviderCity.id] },
            },
          });
          expect(audits.map((audit) => audit.action)).toEqual(
            expect.arrayContaining([
              "SERVICE_CREATED",
              "SERVICE_SUBMITTED",
              "ADMIN_SERVICE_PUBLISHED",
              "ADMIN_SERVICE_REJECTED",
            ]),
          );
          throw rollback;
        },
        { timeout: 30_000 },
      );
    } catch (error) {
      thrown = error;
    } finally {
      await client.$disconnect();
    }
    expect(thrown).toBe(rollback);
  },
  40_000,
);
