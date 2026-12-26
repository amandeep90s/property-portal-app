import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminDashboardRepository } from "@/admin/repositories/prisma-admin-dashboard.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "scopes dashboard counts by permission, city and active session",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const sellerId = randomUUID();
    const noPhoneSellerId = randomUUID();
    const noIdentitySellerId = randomUUID();
    const noRoleSellerId = randomUUID();
    const noListingSellerId = randomUUID();
    const suspendedSellerId = randomUUID();
    const sessionId = randomUUID();
    const typeId = randomUUID();
    const verificationGrantId = randomUUID();
    const listingGrantId = randomUUID();
    const supportGrantId = randomUUID();
    const verifiedIdentityId = randomUUID();
    const city = `Test-${randomUUID()}`;
    const otherCity = `Test-${randomUUID()}`;
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");

    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${noPhoneSellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${noIdentitySellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${noRoleSellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${noListingSellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${suspendedSellerId}::uuid, 'SUSPENDED', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
          const repository = new PrismaAdminDashboardRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          expect(await repository.getDashboard(principal)).toEqual({
            verificationPending: null,
            verificationUnderReview: null,
            listingPendingReview: null,
            listingPublished: null,
            listingActiveInventory: null,
            userTotal: null,
            checkedSellerTotal: null,
            enquiryTotal: null,
            enquiryValid: null,
            enquirySpam: null,
            enquiryContactRevealed: null,
          });
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES
          (${verificationGrantId}::uuid, ${adminId}::uuid, 'SELLER_VERIFICATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid),
          (${listingGrantId}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid),
          (${supportGrantId}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid),
          (${randomUUID()}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid)
      `;
          expect(await repository.getDashboard(principal)).toEqual({
            verificationPending: 0n,
            verificationUnderReview: 0n,
            listingPendingReview: 0n,
            listingPublished: 0n,
            listingActiveInventory: 0n,
            userTotal: null,
            checkedSellerTotal: 0n,
            enquiryTotal: 0n,
            enquiryValid: 0n,
            enquirySpam: 0n,
            enquiryContactRevealed: 0n,
          });
          await tx.$executeRaw`
        INSERT INTO "user_verifications"
          ("id", "user_id", "verification_type", "status", "country_code", "state_code", "city_name", "updated_at")
        VALUES
          (${randomUUID()}::uuid, ${sellerId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', ${city}, statement_timestamp()),
          (${randomUUID()}::uuid, ${sellerId}::uuid, 'IDENTITY', 'UNDER_REVIEW', 'IN', 'PB', ${city}, statement_timestamp()),
          (${randomUUID()}::uuid, ${sellerId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', ${otherCity}, statement_timestamp()),
          (${randomUUID()}::uuid, ${sellerId}::uuid, 'IDENTITY', 'PENDING', NULL, NULL, NULL, statement_timestamp()),
          (${randomUUID()}::uuid, ${adminId}::uuid, 'IDENTITY', 'PENDING', 'IN', 'PB', ${city}, statement_timestamp())
      `;
          await tx.$executeRaw`
        UPDATE "users" SET "phone_verified_at" = statement_timestamp()
        WHERE "id" IN (
          ${sellerId}::uuid, ${noIdentitySellerId}::uuid, ${noRoleSellerId}::uuid, ${noListingSellerId}::uuid
        )
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES
          (${sellerId}::uuid, 'OWNER'), (${sellerId}::uuid, 'DEALER'),
          (${noPhoneSellerId}::uuid, 'OWNER'), (${noIdentitySellerId}::uuid, 'OWNER'),
          (${noListingSellerId}::uuid, 'OWNER')
      `;
          await tx.$executeRaw`
        INSERT INTO "user_verifications"
          ("id", "user_id", "verification_type", "status", "country_code", "state_code", "city_name", "expires_at", "updated_at")
        VALUES
          (${verifiedIdentityId}::uuid, ${sellerId}::uuid, 'IDENTITY', 'VERIFIED', 'IN', 'PB', ${city},
            statement_timestamp() + INTERVAL '1 day', statement_timestamp()),
          (${randomUUID()}::uuid, ${noPhoneSellerId}::uuid, 'IDENTITY', 'VERIFIED', 'IN', 'PB', ${city},
            statement_timestamp() + INTERVAL '1 day', statement_timestamp()),
          (${randomUUID()}::uuid, ${noRoleSellerId}::uuid, 'IDENTITY', 'VERIFIED', 'IN', 'PB', ${city},
            statement_timestamp() + INTERVAL '1 day', statement_timestamp()),
          (${randomUUID()}::uuid, ${noListingSellerId}::uuid, 'IDENTITY', 'VERIFIED', 'IN', 'PB', ${city},
            statement_timestamp() + INTERVAL '1 day', statement_timestamp())
      `;
          await tx.propertyType.create({
            data: { id: typeId, name: "Synthetic", slug: `test-${typeId}`, sortOrder: 0 },
          });
          const listing = {
            sellerUserId: sellerId,
            title: "Synthetic",
            description: "",
            purpose: "SALE",
            propertyTypeId: typeId,
            countryCode: "IN",
            countryName: "India",
            stateCode: "PB",
            stateName: "Punjab",
            cityName: city,
            priceType: "TOTAL",
          };
          const listingIds = [];
          for (const data of [
            { status: "PENDING_REVIEW" },
            { status: "PUBLISHED" },
            { status: "PUBLISHED", cityName: otherCity },
            { status: "PUBLISHED", deletedAt: new Date() },
            { status: "PUBLISHED", expiresAt: new Date(Date.now() - 60_000) },
            { status: "PUBLISHED", sellerUserId: suspendedSellerId },
            { status: "PUBLISHED", sellerUserId: noPhoneSellerId },
            { status: "PUBLISHED", sellerUserId: noIdentitySellerId },
            { status: "PUBLISHED", sellerUserId: noRoleSellerId },
            { status: "DRAFT" },
          ]) {
            const created = await tx.listing.create({
              data: { ...listing, ...data, slug: `test-${randomUUID()}` },
            });
            listingIds.push(created.id);
          }
          for (const [index, status, revealed] of [
            [1, "NEW", true],
            [3, "SPAM", false],
            [2, "SPAM", true],
          ]) {
            await tx.enquiry.create({
              data: {
                listingId: listingIds[index],
                sellerUserId: sellerId,
                customerName: "Synthetic",
                customerPhone: "0000000000",
                consent: true,
                consentAt: new Date(),
                consentNoticeVersion: "test",
                source: "test",
                sellerResponseStatus: status,
                contactRevealedAt: revealed ? new Date() : null,
              },
            });
          }
          expect(await repository.getDashboard(principal)).toEqual({
            verificationPending: 1n,
            verificationUnderReview: 1n,
            listingPendingReview: 1n,
            listingPublished: 6n,
            listingActiveInventory: 4n,
            userTotal: null,
            checkedSellerTotal: 1n,
            enquiryTotal: 2n,
            enquiryValid: 1n,
            enquirySpam: 1n,
            enquiryContactRevealed: 1n,
          });
          const outsideVerificationSellerId = randomUUID();
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "phone_verified_at", "updated_at")
        VALUES (${outsideVerificationSellerId}::uuid, 'ACTIVE', statement_timestamp(),
          statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${outsideVerificationSellerId}::uuid, 'OWNER')
      `;
          await tx.$executeRaw`
        INSERT INTO "user_verifications"
          ("id", "user_id", "verification_type", "status", "country_code", "state_code", "city_name", "expires_at", "updated_at")
        VALUES (${randomUUID()}::uuid, ${outsideVerificationSellerId}::uuid, 'IDENTITY', 'VERIFIED', 'IN', 'PB', ${otherCity},
          statement_timestamp() + INTERVAL '1 day', statement_timestamp())
      `;
          await tx.listing.create({
            data: {
              ...listing,
              sellerUserId: outsideVerificationSellerId,
              status: "PUBLISHED",
              slug: `test-${randomUUID()}`,
            },
          });
          expect((await repository.getDashboard(principal)).checkedSellerTotal).toBe(1n);
          await tx.$executeRaw`
        UPDATE "listings" SET "city_name" = ${otherCity}
        WHERE "id" = ${listingIds[1]}::uuid
      `;
          expect((await repository.getDashboard(principal)).checkedSellerTotal).toBe(0n);
          await tx.$executeRaw`
        UPDATE "listings" SET "city_name" = ${city}
        WHERE "id" = ${listingIds[1]}::uuid
      `;
          expect((await repository.getDashboard(principal)).checkedSellerTotal).toBe(1n);
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${verificationGrantId}::uuid
      `;
          expect(await repository.getDashboard(principal)).toEqual({
            verificationPending: null,
            verificationUnderReview: null,
            listingPendingReview: 1n,
            listingPublished: 7n,
            listingActiveInventory: 5n,
            userTotal: null,
            checkedSellerTotal: null,
            enquiryTotal: 2n,
            enquiryValid: 1n,
            enquirySpam: 1n,
            enquiryContactRevealed: 1n,
          });
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES
          (${randomUUID()}::uuid, ${adminId}::uuid, 'SELLER_VERIFICATION', 'GLOBAL', ${adminId}::uuid),
          (${randomUUID()}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'GLOBAL', ${adminId}::uuid),
          (${randomUUID()}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${adminId}::uuid)
      `;
          const global = await repository.getDashboard(principal);
          expect(global).toEqual({
            verificationPending: BigInt(
              await tx.userVerification.count({
                where: { status: "PENDING", userId: { not: adminId } },
              }),
            ),
            verificationUnderReview: BigInt(
              await tx.userVerification.count({
                where: { status: "UNDER_REVIEW", userId: { not: adminId } },
              }),
            ),
            listingPendingReview: BigInt(
              await tx.listing.count({
                where: { status: "PENDING_REVIEW", deletedAt: null },
              }),
            ),
            listingPublished: BigInt(
              await tx.listing.count({
                where: { status: "PUBLISHED", deletedAt: null },
              }),
            ),
            listingActiveInventory: BigInt(
              await tx.listing.count({
                where: {
                  status: "PUBLISHED",
                  deletedAt: null,
                  OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                  seller: { is: { status: "ACTIVE", deletedAt: null } },
                },
              }),
            ),
            checkedSellerTotal: BigInt(
              await tx.user.count({
                where: {
                  status: "ACTIVE",
                  deletedAt: null,
                  phoneVerifiedAt: { not: null },
                  roles: { some: { role: { in: ["OWNER", "DEALER"] } } },
                  verifications: {
                    some: {
                      verificationType: "IDENTITY",
                      status: "VERIFIED",
                      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                    },
                  },
                  listings: {
                    some: {
                      status: "PUBLISHED",
                      deletedAt: null,
                      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
                    },
                  },
                },
              }),
            ),
            userTotal: BigInt(
              await tx.user.count({
                where: { deletedAt: null, status: { not: "DELETED" }, roles: { none: { role: "ADMIN" } } },
              }),
            ),
            enquiryTotal: BigInt(await tx.enquiry.count()),
            enquiryValid: BigInt(
              await tx.enquiry.count({
                where: { sellerResponseStatus: { not: "SPAM" } },
              }),
            ),
            enquirySpam: BigInt(await tx.enquiry.count({ where: { sellerResponseStatus: "SPAM" } })),
            enquiryContactRevealed: BigInt(await tx.enquiry.count({ where: { contactRevealedAt: { not: null } } })),
          });
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "user_id" = ${adminId}::uuid AND "permission" IN ('USER_SUPPORT', 'LISTING_MODERATION')
      `;
          const expired = await repository.getDashboard(principal);
          expect(expired.userTotal).toBeNull();
          expect(expired.checkedSellerTotal).toBeNull();
          expect(expired.enquiryTotal).toBeNull();
          expect(expired.enquiryValid).toBeNull();
          expect(expired.enquirySpam).toBeNull();
          expect(expired.enquiryContactRevealed).toBeNull();
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = statement_timestamp() WHERE "id" = ${sessionId}::uuid
      `;
          await expect(repository.getDashboard(principal)).rejects.toMatchObject({ code: "SESSION_INVALID" });
          expect(
            await tx.auditLog.count({
              where: { actorUserId: adminId, action: "ADMIN_DASHBOARD_VIEWED" },
            }),
          ).toBe(9);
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
