import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { ADMIN_VISIBLE_LISTING_CONSENT_VERSION } from "@repo/contracts";
import { createPrismaClient } from "@repo/db";
import { PrismaAdminEnquiriesRepository } from "@/admin/repositories/prisma-admin-enquiries.repository.js";
import { PrismaListingEnquiriesRepository } from "@/listings/repositories/prisma-listing-enquiries.repository.js";

const databaseUrl = process.env.ENQUIRY_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("stores consent and scopes enquiry reads and status updates to the seller", async () => {
  const client = createPrismaClient(databaseUrl);
  const sellerId = randomUUID();
  const otherSellerId = randomUUID();
  const customerId = randomUUID();
  const propertyTypeId = randomUUID();
  const listingId = randomUUID();
  const otherListingId = randomUUID();
  const rollback = new Error("rollback enquiry fixtures");

  try {
    await client.$transaction(
      async (transaction) => {
        await transaction.$executeRaw`
        INSERT INTO "users" (
          "id", "phone", "status", "email_verified_at", "phone_verified_at", "updated_at"
        ) VALUES
          (${sellerId}::uuid, '+919876543201', 'ACTIVE', statement_timestamp(),
            statement_timestamp(), statement_timestamp()),
          (${otherSellerId}::uuid, '+919876543202', 'ACTIVE', statement_timestamp(),
            statement_timestamp(), statement_timestamp()),
          (${customerId}::uuid, '+919876543203', 'ACTIVE', statement_timestamp(),
            NULL, statement_timestamp())
      `;
        await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${sellerId}::uuid, 'OWNER'), (${otherSellerId}::uuid, 'DEALER')
      `;
        await transaction.$executeRaw`
        INSERT INTO "user_profiles" (
          "user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at"
        ) VALUES
          (${sellerId}::uuid, ${`seller-${sellerId}`}, 'Seller One', 'IN', 'India',
            'PB', 'Punjab', 'Pathankot', statement_timestamp()),
          (${otherSellerId}::uuid, ${`seller-${otherSellerId}`}, 'Seller Two', 'IN', 'India',
            'PB', 'Punjab', 'Pathankot', statement_timestamp())
      `;
        await transaction.$executeRaw`
        INSERT INTO "property_types" ("id", "name", "slug", "is_active", "updated_at")
        VALUES (${propertyTypeId}::uuid, 'Enquiry Test Property',
          ${`enquiry-${propertyTypeId}`}, true, statement_timestamp())
      `;
        await transaction.$executeRaw`
        INSERT INTO "listings" (
          "id", "seller_user_id", "title", "slug", "description", "purpose",
          "property_type_id", "country_code", "country_name", "state_code",
          "state_name", "city_name", "price_type", "status", "published_at",
          "expires_at", "updated_at"
        ) VALUES
          (${listingId}::uuid, ${sellerId}::uuid, 'Seller One Listing', ${`listing-${listingId}`},
            'Synthetic enquiry listing', 'SALE', ${propertyTypeId}::uuid, 'IN',
            'India', 'PB', 'Punjab', 'Pathankot', 'TOTAL', 'PUBLISHED',
            statement_timestamp(), statement_timestamp() + INTERVAL '30 days', statement_timestamp()),
          (${otherListingId}::uuid, ${otherSellerId}::uuid, 'Seller Two Listing', ${`listing-${otherListingId}`},
            'Synthetic enquiry listing', 'SALE', ${propertyTypeId}::uuid, 'IN',
            'India', 'PB', 'Punjab', 'Pathankot', 'TOTAL', 'PUBLISHED',
            statement_timestamp(), statement_timestamp() + INTERVAL '30 days', statement_timestamp())
      `;

        const repository = new PrismaListingEnquiriesRepository({
          client: { $transaction: (callback) => callback(transaction) },
        });
        const input = {
          customerName: "Customer One",
          customerPhone: "+919876543210",
          consent: true,
          consentNoticeVersion: "contact-v1",
          marketingOptIn: false,
        };
        const created = await repository.create(`listing-${listingId}`, input, customerId);
        expect(created.seller).toEqual({
          name: "Seller One",
          phone: "+919876543201",
          whatsappUrl: "https://wa.me/919876543201",
        });
        const duplicate = await repository.create(`listing-${listingId}`, input, customerId);
        expect(duplicate).toEqual(created);
        expect(
          await transaction.enquiry.count({
            where: { listingId, customerPhone: input.customerPhone },
          }),
        ).toBe(1);
        expect(
          await transaction.notification.count({
            where: { userId: sellerId, type: "ENQUIRY_RECEIVED" },
          }),
        ).toBe(1);
        expect(
          await transaction.auditLog.count({
            where: { entityId: created.id, action: "ENQUIRY_CONTACT_REVEALED" },
          }),
        ).toBe(1);

        const stored = await transaction.enquiry.findUniqueOrThrow({ where: { id: created.id } });
        expect(stored).toMatchObject({
          customerUserId: customerId,
          consent: true,
          consentNoticeVersion: "contact-v1",
          marketingOptIn: false,
          sellerResponseStatus: "NEW",
        });
        expect(stored.consentAt).toEqual(stored.contactRevealedAt);
        const notification = await transaction.notification.findFirstOrThrow({
          where: { userId: sellerId, type: "ENQUIRY_RECEIVED" },
        });
        expect(notification).toMatchObject({
          channel: "EMAIL",
          status: "PENDING",
          payload: { enquiryId: created.id },
        });
        const outboxEvent = await transaction.outboxEvent.findFirstOrThrow({
          where: {
            aggregateType: "ENQUIRY",
            aggregateId: created.id,
            eventType: "ENQUIRY_NOTIFICATION_REQUESTED",
          },
        });
        expect(outboxEvent.payload).toEqual({ notificationId: notification.id });

        const rateLimitedPhone = "+919876543212";
        for (let index = 0; index < 5; index += 1) {
          await transaction.enquiry.create({
            data: {
              listingId: otherListingId,
              sellerUserId: otherSellerId,
              customerName: "Historical Customer",
              customerPhone: rateLimitedPhone,
              consent: true,
              consentAt: new Date(),
              consentNoticeVersion: "contact-v1",
              contactRevealedAt: new Date(),
              source: "listing",
            },
          });
        }
        await expect(
          repository.create(`listing-${listingId}`, { ...input, customerPhone: rateLimitedPhone }),
        ).rejects.toMatchObject({ code: "RATE_LIMITED" });

        const page = await repository.listForSeller(sellerId, { page: 1, pageSize: 20 });
        expect(page.map(({ id }) => id)).toEqual([created.id]);
        await expect(repository.updateStatus(otherSellerId, created.id, { status: "CONTACTED" })).rejects.toMatchObject(
          { code: "NOT_FOUND" },
        );
        await expect(repository.create(`listing-${listingId}`, input, sellerId)).rejects.toMatchObject({
          code: "FORBIDDEN",
        });
        expect(
          (await repository.updateStatus(sellerId, created.id, { status: "CONTACTED" })).sellerResponseStatus,
        ).toBe("CONTACTED");

        const audits = await transaction.auditLog.findMany({
          where: { entityType: "ENQUIRY", entityId: created.id },
        });
        expect(audits.map(({ action }) => action).sort()).toEqual([
          "ENQUIRY_CONTACT_REVEALED",
          "ENQUIRY_STATUS_CHANGED",
        ]);
        expect(
          await transaction.auditLog.count({
            where: { actorUserId: sellerId, action: "SELLER_ENQUIRIES_VIEWED" },
          }),
        ).toBe(1);

        const adminId = randomUUID();
        const sessionId = randomUUID();
        await transaction.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
        await transaction.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
      `;
        await transaction.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true,
          statement_timestamp() + INTERVAL '15 minutes')
      `;
        await transaction.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${adminId}::uuid)
      `;
        const adminRepository = new PrismaAdminEnquiriesRepository({
          client: { $transaction: (callback) => callback(transaction) },
        });
        const admin = { userId: adminId, adminSessionId: sessionId };
        const query = { page: 1, pageSize: 20 };

        const repeated = await repository.create(`listing-${listingId}`, {
          ...input,
          consentNoticeVersion: ADMIN_VISIBLE_LISTING_CONSENT_VERSION,
        });
        expect(repeated.id).toBe(created.id);
        await transaction.enquiry.update({
          where: { id: created.id },
          data: { consentNoticeVersion: ADMIN_VISIBLE_LISTING_CONSENT_VERSION },
        });
        expect(await adminRepository.list(admin, query)).toEqual([]);

        const newer = await repository.create(`listing-${listingId}`, {
          ...input,
          customerPhone: "+919876543219",
          consentNoticeVersion: ADMIN_VISIBLE_LISTING_CONSENT_VERSION,
        });
        const adminRows = await adminRepository.list(admin, query);
        expect(adminRows.map(({ id }) => id)).toEqual([newer.id]);
        expect(adminRows[0]).toMatchObject({
          customerName: input.customerName,
          sellerId,
          sellerName: "Seller One",
          sellerCapabilities: ["OWNER"],
        });
        expect(adminRows[0]).not.toHaveProperty("customerPhone");
        await transaction.$executeRaw`
        UPDATE "admin_access_scopes"
        SET "scope_type" = 'CITY', "country_code" = 'IN', "state_code" = 'PB', "city_name" = 'Pathankot'
        WHERE "user_id" = ${adminId}::uuid AND "permission" = 'USER_SUPPORT'
      `;
        expect(await adminRepository.list(admin, query)).toEqual([]);
        const adminAudit = await transaction.auditLog.findFirstOrThrow({
          where: { actorUserId: adminId, action: "ADMIN_ENQUIRIES_VIEWED" },
          orderBy: { createdAt: "desc" },
        });
        expect(JSON.stringify(adminAudit.metadata)).not.toContain(input.customerPhone);
        await transaction.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "user_id" = ${adminId}::uuid AND "permission" = 'USER_SUPPORT'
      `;
        expect(await adminRepository.list(admin, query)).toEqual([]);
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
});
