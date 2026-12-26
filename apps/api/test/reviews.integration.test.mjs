import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { createPrismaClient } from "@repo/db";
import { PrismaReviewsRepository } from "@/reviews/reviews.repository.js";

const databaseUrl = process.env.REVIEWS_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "requires matching enquiries and exposes only approved reviews",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const reviewerId = randomUUID();
    const sellerId = randomUUID();
    const providerId = randomUUID();
    const propertyTypeId = randomUUID();
    const listingId = randomUUID();
    const otherListingId = randomUUID();
    const categoryId = randomUUID();
    const serviceId = randomUUID();
    const otherServiceId = randomUUID();
    const draftServiceId = randomUUID();
    const rollback = new Error("rollback review fixtures");

    try {
      await client.$transaction(
        async (transaction) => {
          await transaction.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES
          (${reviewerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${providerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await transaction.$executeRaw`
        INSERT INTO "user_profiles" (
          "user_id", "username", "full_name", "country_code", "country_name",
          "state_code", "state_name", "city_name", "updated_at"
        ) VALUES
          (${reviewerId}::uuid, ${`reviewer-${reviewerId}`}, 'Synthetic Reviewer',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp()),
          (${sellerId}::uuid, ${`seller-${sellerId}`}, 'Synthetic Seller',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp()),
          (${providerId}::uuid, ${`provider-${providerId}`}, 'Synthetic Provider',
            'IN', 'India', 'PB', 'Punjab', 'Pathankot', statement_timestamp())
      `;
          await transaction.propertyType.create({
            data: { id: propertyTypeId, name: "Synthetic property", slug: `property-${propertyTypeId}`, sortOrder: 0 },
          });
          await transaction.serviceCategory.create({
            data: { id: categoryId, name: "Synthetic category", slug: `category-${categoryId}` },
          });
          const listing = await transaction.listing.create({
            data: {
              id: listingId,
              sellerUserId: sellerId,
              title: "Synthetic listing",
              slug: `listing-${listingId}`,
              description: "Synthetic description",
              purpose: "SALE",
              propertyTypeId,
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Pathankot",
              priceType: "TOTAL",
            },
          });
          const otherListing = await transaction.listing.create({
            data: {
              id: otherListingId,
              sellerUserId: sellerId,
              title: "Unenquired listing",
              slug: `listing-${otherListingId}`,
              description: "Synthetic description",
              purpose: "SALE",
              propertyTypeId,
              countryCode: "IN",
              countryName: "India",
              stateCode: "PB",
              stateName: "Punjab",
              cityName: "Pathankot",
              priceType: "TOTAL",
            },
          });
          await transaction.service.create({
            data: {
              id: serviceId,
              providerUserId: providerId,
              categoryId,
              title: "Synthetic service",
              description: "Synthetic service description",
              priceType: "QUOTE",
              serviceArea: { localityIds: [randomUUID()] },
              status: "PUBLISHED",
            },
          });
          await transaction.service.create({
            data: {
              id: draftServiceId,
              providerUserId: providerId,
              categoryId,
              title: "Private synthetic service",
              description: "Private synthetic service description",
              priceType: "QUOTE",
              serviceArea: { localityIds: [randomUUID()] },
            },
          });
          await transaction.service.create({
            data: {
              id: otherServiceId,
              providerUserId: providerId,
              categoryId,
              title: "Another synthetic service",
              description: "Another synthetic service description",
              priceType: "QUOTE",
              serviceArea: { localityIds: [randomUUID()] },
              status: "PUBLISHED",
            },
          });
          await transaction.enquiry.create({
            data: {
              listingId: listing.id,
              sellerUserId: sellerId,
              customerUserId: reviewerId,
              customerName: "Synthetic Reviewer",
              customerPhone: "+15550000001",
              consent: true,
              consentAt: new Date(),
              consentNoticeVersion: "listing-enquiry-test",
              source: "integration-test",
            },
          });
          await transaction.$executeRaw`
        INSERT INTO "service_enquiries" (
          "id", "service_id", "provider_user_id", "customer_user_id",
          "consent", "consent_at", "consent_notice_version"
        ) VALUES (
          ${randomUUID()}::uuid, ${serviceId}::uuid, ${providerId}::uuid,
          ${reviewerId}::uuid, true, statement_timestamp(), 'service-enquiry-test'
        )
      `;
          await transaction.$executeRaw`
        INSERT INTO "service_enquiries" (
          "id", "service_id", "provider_user_id", "customer_user_id",
          "consent", "consent_at", "consent_notice_version"
        ) VALUES (
          ${randomUUID()}::uuid, ${otherServiceId}::uuid, ${providerId}::uuid,
          ${reviewerId}::uuid, true, statement_timestamp(), 'service-enquiry-test'
        )
      `;

          const repository = new PrismaReviewsRepository({
            client: { $transaction: (callback, _options) => callback(transaction) },
          });
          const userReview = await repository.create(reviewerId, {
            contextType: "USER",
            targetUsername: `seller-${sellerId}`,
            rating: 5,
          });
          const listingReview = await repository.create(reviewerId, {
            contextType: "LISTING",
            contextId: listing.id,
            rating: 4,
            review: "Good experience",
          });
          const serviceReview = await repository.create(reviewerId, {
            contextType: "SERVICE",
            contextId: serviceId,
            rating: 3,
          });
          const otherServiceReview = await repository.create(reviewerId, {
            contextType: "SERVICE",
            contextId: otherServiceId,
            rating: 5,
          });
          expect(userReview.status).toBe("PENDING");
          expect(listingReview.status).toBe("PENDING");
          expect(serviceReview.status).toBe("PENDING");
          await expect(
            repository.create(reviewerId, {
              contextType: "LISTING",
              contextId: otherListing.id,
              rating: 5,
            }),
          ).rejects.toMatchObject({ code: "FORBIDDEN" });
          await expect(
            repository.create(reviewerId, {
              contextType: "USER",
              targetUsername: `reviewer-${reviewerId}`,
              rating: 5,
            }),
          ).rejects.toMatchObject({ code: "FORBIDDEN" });
          await transaction.review.updateMany({
            where: { id: { in: [userReview.id, listingReview.id, serviceReview.id, otherServiceReview.id] } },
            data: { status: "APPROVED" },
          });
          await transaction.listing.update({
            where: { id: listing.id },
            data: {
              status: "PUBLISHED",
              publishedAt: new Date(),
              expiresAt: new Date(Date.now() + 60_000),
            },
          });
          const page = await repository.listApprovedForUsername(`seller-${sellerId}`, {
            page: 1,
            pageSize: 1,
          });
          expect(page).toMatchObject({
            page: 1,
            pageSize: 1,
            hasMore: true,
            totalApproved: 2,
            averageRating: 4.5,
          });
          expect(page.items).toHaveLength(1);
          expect(page.items[0].reviewer).toEqual({
            username: `reviewer-${reviewerId}`,
            fullName: "Synthetic Reviewer",
          });
          const listingReviews = await repository.listApprovedForListing(listing.id, {
            page: 1,
            pageSize: 20,
          });
          expect(listingReviews).toMatchObject({
            page: 1,
            pageSize: 20,
            hasMore: false,
            totalApproved: 1,
            averageRating: 4,
          });
          expect(listingReviews.items[0]).toMatchObject({
            reviewer: {
              username: `reviewer-${reviewerId}`,
              fullName: "Synthetic Reviewer",
            },
            rating: 4,
            review: "Good experience",
          });
          const serviceReviews = await repository.listApprovedForService(serviceId, {
            page: 1,
            pageSize: 20,
          });
          expect(serviceReviews).toMatchObject({
            page: 1,
            pageSize: 20,
            hasMore: false,
            totalApproved: 1,
            averageRating: 3,
          });
          expect(serviceReviews.items[0]).toMatchObject({
            reviewer: {
              username: `reviewer-${reviewerId}`,
              fullName: "Synthetic Reviewer",
            },
            rating: 3,
          });
          await expect(
            repository.listApprovedForService(draftServiceId, {
              page: 1,
              pageSize: 20,
            }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await expect(
            repository.listApprovedForListing(otherListing.id, {
              page: 1,
              pageSize: 20,
            }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(
            await transaction.auditLog.count({
              where: { actorUserId: reviewerId, action: "REVIEW_CREATED" },
            }),
          ).toBe(4);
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
