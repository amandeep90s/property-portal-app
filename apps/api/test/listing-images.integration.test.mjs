import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { jest } from "@jest/globals";

import { createPrismaClient } from "@repo/db";
import { PrismaListingImagesRepository } from "@/listings/repositories/prisma-listing-images.repository.js";

const databaseUrl = process.env.LISTING_DRAFT_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("scopes draft, public and moderator image access", async () => {
  const client = createPrismaClient(databaseUrl);
  const ownerId = randomUUID();
  const otherId = randomUUID();
  const adminId = randomUUID();
  const sessionId = randomUUID();
  const typeId = randomUUID();
  const draftId = randomUUID();
  const publicId = randomUUID();
  const reviewId = randomUUID();
  const imageId = randomUUID();
  const slug = `test-${randomUUID()}`;
  const city = `Test-${randomUUID()}`;
  const rollback = new Error("rollback test fixtures");

  try {
    await client.$transaction(
      async (tx) => {
        await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${ownerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
        await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${ownerId}::uuid, 'OWNER'), (${otherId}::uuid, 'OWNER'), (${adminId}::uuid, 'ADMIN')
      `;
        await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
        const grantId = randomUUID();
        await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'LISTING_MODERATION', 'CITY', 'IN', 'PB', ${city}, ${adminId}::uuid)
      `;
        await tx.propertyType.create({ data: { id: typeId, name: "Synthetic", slug: `test-${typeId}` } });
        const common = {
          sellerUserId: ownerId,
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
        await tx.listing.create({ data: { ...common, id: draftId, slug: `test-${draftId}` } });
        await tx.listing.create({
          data: { ...common, id: publicId, slug, status: "PUBLISHED", publishedAt: new Date() },
        });
        await tx.listing.create({
          data: { ...common, id: reviewId, slug: `test-${reviewId}`, status: "PENDING_REVIEW" },
        });
        await tx.listingImage.createMany({
          data: [
            { listingId: publicId, storageKey: "listing-images/public.jpg", sortOrder: 0 },
            { listingId: reviewId, storageKey: "listing-images/review.jpg", sortOrder: 0 },
          ],
        });
        const repository = new PrismaListingImagesRepository({
          client: { $transaction: (callback) => callback(tx), $queryRaw: tx.$queryRaw.bind(tx) },
        });
        const save = jest.fn();
        await expect(
          repository.add(
            otherId,
            draftId,
            {
              id: imageId,
              key: "listing-images/draft.jpg",
              width: 10,
              height: 10,
            },
            save,
            jest.fn(),
          ),
        ).rejects.toMatchObject({ code: "NOT_FOUND" });
        expect(save).not.toHaveBeenCalled();
        await repository.add(
          ownerId,
          draftId,
          {
            id: imageId,
            key: "listing-images/draft.jpg",
            width: 10,
            height: 10,
          },
          save,
          jest.fn(),
        );
        expect((await repository.listDraft(ownerId, draftId))[0]).toMatchObject({ id: imageId, isCover: true });
        const secondImageId = randomUUID();
        await repository.add(
          ownerId,
          draftId,
          {
            id: secondImageId,
            key: "listing-images/second.jpg",
            width: 10,
            height: 10,
          },
          save,
          jest.fn(),
        );
        expect(
          await tx.auditLog.count({
            where: { entityId: draftId, action: "LISTING_IMAGE_UPLOADED" },
          }),
        ).toBe(2);
        expect((await tx.listing.findUniqueOrThrow({ where: { id: draftId } })).duplicateMatchRevision).toBe(2);
        await repository.cover(ownerId, draftId, secondImageId);
        expect(
          await tx.auditLog.count({
            where: { entityId: draftId, action: "LISTING_IMAGE_COVER_SELECTED" },
          }),
        ).toBe(1);
        await expect(repository.listDraft(otherId, draftId)).rejects.toMatchObject({ code: "NOT_FOUND" });
        await expect(repository.cover(otherId, draftId, secondImageId)).rejects.toMatchObject({ code: "NOT_FOUND" });
        await expect(repository.remove(otherId, draftId, secondImageId)).rejects.toMatchObject({ code: "NOT_FOUND" });
        expect((await repository.listDraft(ownerId, draftId)).find((item) => item.isCover).id).toBe(secondImageId);
        expect(await repository.remove(ownerId, draftId, secondImageId)).toBe("listing-images/second.jpg");
        expect((await repository.listDraft(ownerId, draftId))[0]).toMatchObject({ id: imageId, isCover: true });
        expect((await tx.listing.findUniqueOrThrow({ where: { id: draftId } })).duplicateMatchRevision).toBe(3);
        expect(
          await tx.auditLog.count({
            where: { entityId: draftId, action: "LISTING_IMAGE_DELETED" },
          }),
        ).toBe(1);
        expect((await repository.listPublic(slug))[0].storageKey).toBe("listing-images/public.jpg");
        await tx.listing.update({ where: { id: publicId }, data: { expiresAt: new Date(0) } });
        await expect(repository.listPublic(slug)).rejects.toMatchObject({ code: "NOT_FOUND" });
        const principal = { userId: adminId, adminSessionId: sessionId };
        expect((await repository.listReview(principal, reviewId))[0].storageKey).toBe("listing-images/review.jpg");
        await tx.adminAccessScope.update({ where: { id: grantId }, data: { cityName: "Other city" } });
        await expect(repository.listReview(principal, reviewId)).rejects.toMatchObject({
          code: "NOT_FOUND",
        });
        throw rollback;
      },
      { timeout: 30_000 },
    );
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await client.$disconnect();
  }
});
