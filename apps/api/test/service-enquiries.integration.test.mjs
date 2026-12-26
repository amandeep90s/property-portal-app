import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient, SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT } from "@repo/db";
import { PrismaServiceEnquiriesRepository } from "@/services/repositories/prisma-service-enquiries.repository.js";

const databaseUrl = process.env.SERVICE_ENQUIRIES_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "records consent, scopes provider access, and queues notification atomically",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const providerId = randomUUID();
    const customerId = randomUUID();
    const phoneOnlyCustomerId = randomUUID();
    const otherUserId = randomUUID();
    const categoryId = randomUUID();
    const serviceId = randomUUID();
    const rollback = new Error("rollback service enquiry fixtures");
    let thrown;

    try {
      await client.$transaction(
        async (transaction) => {
          await transaction.$executeRaw`
        INSERT INTO "users" (
          "id", "email", "phone", "status", "email_verified_at",
          "phone_verified_at", "updated_at"
        ) VALUES
          (${providerId}::uuid, ${`provider-${providerId}@example.test`}, ${"+15550000001"},
            'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp()),
          (${customerId}::uuid, ${`customer-${customerId}@example.test`}, ${"+15550000002"},
            'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp()),
          (${phoneOnlyCustomerId}::uuid, NULL, ${"+15550000004"},
            'ACTIVE', NULL, statement_timestamp(), statement_timestamp()),
          (${otherUserId}::uuid, ${`other-${otherUserId}@example.test`}, ${"+15550000003"},
            'ACTIVE', statement_timestamp(), statement_timestamp(), statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${providerId}::uuid, 'SERVICE_PROVIDER')
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_profiles" (
          "user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at"
        ) VALUES
          (${providerId}::uuid, ${`provider-${providerId}`}, 'Synthetic Provider',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp()),
          (${customerId}::uuid, ${`customer-${customerId}`}, 'Synthetic Customer',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp()),
          (${phoneOnlyCustomerId}::uuid, ${`phone-only-${phoneOnlyCustomerId}`}, 'Phone-only Customer',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp())
      `;
          await transaction.serviceCategory.create({
            data: { id: categoryId, name: "Synthetic category", slug: `category-${categoryId}` },
          });
          await transaction.service.create({
            data: {
              id: serviceId,
              providerUserId: providerId,
              categoryId,
              title: "Synthetic service",
              description: "Synthetic service description for integration tests.",
              priceType: "QUOTE",
              serviceArea: { localityIds: [randomUUID()] },
              status: "PUBLISHED",
            },
          });

          const repository = new PrismaServiceEnquiriesRepository({
            client: {
              $transaction: (callback) => callback(transaction),
              $queryRaw: transaction.$queryRaw.bind(transaction),
              notification: transaction.notification,
              auditLog: transaction.auditLog,
              outboxEvent: transaction.outboxEvent,
            },
          });
          const created = await repository.create(serviceId, customerId, {
            consent: true,
            consentNoticeVersion: "service-enquiry-v1",
            message: "Please contact me about availability.",
          });
          expect(created).toMatchObject({ serviceId });
          expect(created.createdAt).toMatch(/Z$/);
          const phoneOnlyCreated = await repository.create(serviceId, phoneOnlyCustomerId, {
            consent: true,
            consentNoticeVersion: "service-enquiry-v1",
          });

          const leads = await repository.listForProvider(providerId, { page: 1, pageSize: 20 });
          expect(leads).toHaveLength(2);
          expect(leads).toContainEqual(
            expect.objectContaining({
              id: created.id,
              serviceId,
              customerName: "Synthetic Customer",
              customerEmail: `customer-${customerId}@example.test`,
              customerPhone: "+15550000002",
              message: "Please contact me about availability.",
            }),
          );
          expect(leads).toContainEqual(
            expect.objectContaining({
              id: phoneOnlyCreated.id,
              customerName: "Phone-only Customer",
              customerEmail: null,
              customerPhone: "+15550000004",
              message: null,
            }),
          );
          await expect(repository.listForProvider(otherUserId, { page: 1, pageSize: 20 })).rejects.toMatchObject({
            code: "CAPABILITY_REQUIRED",
          });
          await expect(
            repository.create(serviceId, providerId, {
              consent: true,
              consentNoticeVersion: "service-enquiry-v1",
            }),
          ).rejects.toMatchObject({ code: "FORBIDDEN" });

          const notification = await transaction.notification.findFirst({
            where: { userId: providerId, type: "SERVICE_ENQUIRY_RECEIVED" },
          });
          expect(notification?.payload).toMatchObject({ serviceEnquiryId: created.id });
          const outbox = await transaction.outboxEvent.findFirst({
            where: {
              aggregateId: created.id,
              eventType: SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
            },
          });
          expect(outbox).not.toBeNull();
          const creationAudit = await transaction.auditLog.findFirst({
            where: { entityType: "SERVICE_ENQUIRY", entityId: created.id },
          });
          expect(creationAudit?.action).toBe("SERVICE_ENQUIRY_CREATED");
          const readAudit = await transaction.auditLog.findFirst({
            where: {
              entityType: "SERVICE_ENQUIRY",
              action: "PROVIDER_SERVICE_ENQUIRIES_VIEWED",
              actorUserId: providerId,
            },
          });
          expect(readAudit).not.toBeNull();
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
