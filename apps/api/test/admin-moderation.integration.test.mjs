import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminModerationRepository } from "@/admin/repositories/prisma-admin-moderation.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "scopes review and report decisions, excludes conflicts, and records audits",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const userId = randomUUID();
    const sellerId = randomUUID();
    const sessionId = randomUUID();
    const grantId = randomUUID();
    const city = `Test-${randomUUID()}`;
    const principal = { userId: adminId, adminSessionId: sessionId };
    const rollback = new Error("rollback test fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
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
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid)
      `;
          const propertyType = await tx.propertyType.create({
            data: { name: "Synthetic", slug: `test-${randomUUID()}`, sortOrder: 0 },
          });
          const listing = await tx.listing.create({
            data: {
              sellerUserId: sellerId,
              title: "Synthetic",
              slug: `test-${randomUUID()}`,
              description: "",
              purpose: "SALE",
              propertyTypeId: propertyType.id,
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: city,
              priceType: "TOTAL",
            },
          });
          const otherListing = await tx.listing.create({
            data: {
              sellerUserId: sellerId,
              title: "Synthetic",
              slug: `test-${randomUUID()}`,
              description: "",
              purpose: "SALE",
              propertyTypeId: propertyType.id,
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: `Test-${randomUUID()}`,
              priceType: "TOTAL",
            },
          });
          const review = await tx.review.create({
            data: {
              reviewerUserId: userId,
              reviewedUserId: sellerId,
              contextType: "LISTING",
              contextId: listing.id,
              listingId: listing.id,
              rating: 5,
            },
          });
          const userReview = await tx.review.create({
            data: {
              reviewerUserId: userId,
              reviewedUserId: sellerId,
              contextType: "USER",
              contextId: sellerId,
              rating: 3,
            },
          });
          const otherReview = await tx.review.create({
            data: {
              reviewerUserId: userId,
              reviewedUserId: sellerId,
              contextType: "LISTING",
              contextId: otherListing.id,
              listingId: otherListing.id,
              rating: 4,
            },
          });
          const listingReport = await tx.report.create({
            data: { reporterUserId: userId, targetType: "LISTING", targetId: listing.id, reason: "SPAM" },
          });
          const reviewReport = await tx.report.create({
            data: { reporterUserId: userId, targetType: "REVIEW", targetId: review.id, reason: "SPAM" },
          });
          const userReport = await tx.report.create({
            data: { reporterUserId: userId, targetType: "USER", targetId: sellerId, reason: "SCAM" },
          });
          const selfReport = await tx.report.create({
            data: { reporterUserId: adminId, targetType: "LISTING", targetId: listing.id, reason: "OTHER" },
          });
          const otherReport = await tx.report.create({
            data: { reporterUserId: userId, targetType: "LISTING", targetId: otherListing.id, reason: "OTHER" },
          });
          const repository = new PrismaAdminModerationRepository({
            client: { $transaction: (callback) => callback(tx) },
          });
          const query = { page: 1, pageSize: 50 };
          expect((await repository.listReviews(principal, query)).map((row) => row.id)).toEqual([review.id]);
          expect((await repository.listReports(principal, query)).map((row) => row.id).sort()).toEqual(
            [listingReport.id, reviewReport.id].sort(),
          );
          await expect(
            repository.changeReview(principal, userReview.id, { status: "APPROVED", reason: "ok" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.changeReview(principal, otherReview.id, { status: "APPROVED", reason: "ok" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.resolveReport(principal, otherReport.id, { status: "RESOLVED", reason: "ok" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.resolveReport(principal, selfReport.id, { status: "RESOLVED", reason: "ok" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await repository.changeReview(principal, review.id, { status: "APPROVED", reason: "ok" });
          await repository.changeReview(principal, review.id, { status: "HIDDEN", reason: "policy" });
          await expect(
            repository.changeReview(principal, review.id, { status: "HIDDEN", reason: "again" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await repository.resolveReport(principal, listingReport.id, { status: "RESOLVED", reason: "investigated" });
          await expect(
            repository.resolveReport(principal, listingReport.id, { status: "DISMISSED", reason: "again" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("DRAFT");
          expect((await tx.report.findUniqueOrThrow({ where: { id: listingReport.id } })).reviewedById).toBe(adminId);
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "scope_type" = 'GLOBAL',
          "country_code" = NULL, "state_code" = NULL, "city_name" = NULL WHERE "id" = ${grantId}::uuid
      `;
          expect((await repository.listReports(principal, query)).map((row) => row.id)).toContain(userReport.id);
          expect((await repository.listReviews(principal, query)).map((row) => row.id)).toContain(userReview.id);
          await tx.$executeRaw`UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second' WHERE "id" = ${grantId}::uuid`;
          await expect(
            repository.resolveReport(principal, userReport.id, { status: "DISMISSED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = NULL WHERE "id" = ${grantId}::uuid
      `;
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "revoked_at" = statement_timestamp() WHERE "id" = ${sessionId}::uuid
      `;
          await expect(
            repository.changeReview(principal, userReview.id, { status: "APPROVED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(
            await tx.auditLog.count({ where: { actorUserId: adminId, action: "ADMIN_REVIEW_STATUS_CHANGED" } }),
          ).toBe(2);
          expect(await tx.auditLog.count({ where: { actorUserId: adminId, action: "ADMIN_REPORT_RESOLVED" } })).toBe(1);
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
