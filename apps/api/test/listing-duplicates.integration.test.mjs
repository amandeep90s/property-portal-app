import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { createPrismaClient } from "@repo/db";
import { duplicateCandidateComparisonResponseSchema } from "@repo/contracts";
import { PrismaListingDuplicatesRepository } from "@/listings/repositories/prisma-listing-duplicates.repository.js";
import { PrismaListingPublicationRepository } from "@/listings/repositories/prisma-listing-publication.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest("requires scoped human review, owner appeals, and re-moderation after overturning", async () => {
  const client = createPrismaClient(databaseUrl);
  const adminId = randomUUID();
  const sellerId = randomUUID();
  const otherSellerId = randomUUID();
  const sessionId = randomUUID();
  const grantId = randomUUID();
  const candidateId = randomUUID();
  const city = `Test-${randomUUID()}`;
  const principal = { userId: adminId, adminSessionId: sessionId };
  const rollback = new Error("rollback test fixtures");
  try {
    await client.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${sellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${otherSellerId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
      await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role")
        VALUES (${adminId}::uuid, 'ADMIN'), (${sellerId}::uuid, 'OWNER'), (${otherSellerId}::uuid, 'OWNER')
      `;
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
      const common = {
        title: "Synthetic", description: "", purpose: "SALE", propertyTypeId: propertyType.id,
        countryCode: "IN", countryName: "India", stateCode: "PB", stateName: "Punjab",
        cityName: city, priceType: "TOTAL",
      };
      const listing = await tx.listing.create({
        data: { ...common, sellerUserId: sellerId, slug: `test-${randomUUID()}`, status: "PUBLISHED" },
      });
      const other = await tx.listing.create({
        data: { ...common, sellerUserId: otherSellerId, slug: `test-${randomUUID()}`, status: "PUBLISHED" },
      });
      await tx.user.update({ where: { id: sellerId }, data: { phoneVerifiedAt: new Date() } });
      await tx.userVerification.create({
        data: { userId: sellerId, verificationType: "IDENTITY", status: "VERIFIED" },
      });
      await tx.listingAuthorization.create({
        data: { listingId: listing.id, submitterUserId: sellerId, authorityType: "OWNER", status: "APPROVED" },
      });
      await tx.listingImage.create({
        data: { listingId: listing.id, storageKey: `synthetic-${randomUUID()}`, sortOrder: 0 },
      });
      const [first, second] = [listing.id, other.id].sort();
      await tx.$executeRaw`
        INSERT INTO "listing_duplicate_candidates" ("id", "listing_id", "candidate_listing_id", "similarity_score")
        VALUES (${candidateId}::uuid, ${first}::uuid, ${second}::uuid, 0.9000)
      `;
      const repository = new PrismaListingDuplicatesRepository({ client: { $transaction: (callback) => callback(tx) } });
      const publication = new PrismaListingPublicationRepository({ client: { $transaction: (callback) => callback(tx) } });
      expect((await repository.listCandidates(principal, { page: 1, pageSize: 20 })).map((row) => row.id))
        .toContain(candidateId);
      const comparison = await repository.comparison(principal, candidateId);
      expect(duplicateCandidateComparisonResponseSchema.parse(comparison)).toEqual(comparison);
      expect([comparison.listing.id, comparison.candidateListing.id]).toEqual([first, second]);
      expect(comparison.listing.status).toBe("PUBLISHED");
      expect(comparison.candidateListing.status).toBe("PUBLISHED");
      expect(comparison.listing).not.toHaveProperty("sellerUserId");
      expect(comparison.listing).not.toHaveProperty("storageKey");
      expect(await tx.auditLog.count({ where: {
        actorUserId: adminId, action: "ADMIN_DUPLICATE_COMPARISON_VIEWED", entityId: candidateId,
      } })).toBe(1);
      await tx.listing.update({ where: { id: other.id }, data: { status: "REJECTED", deletedAt: new Date() } });
      const deletedComparison = await repository.comparison(principal, candidateId);
      const deletedListing = [deletedComparison.listing, deletedComparison.candidateListing].find((item) => item.id === other.id);
      expect(deletedListing).toMatchObject({ status: "REJECTED", isDeleted: true });
      await tx.listing.update({ where: { id: other.id }, data: { status: "PUBLISHED", deletedAt: null } });
      await tx.listing.update({ where: { id: other.id }, data: { sellerUserId: adminId } });
      await expect(repository.comparison(principal, candidateId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await tx.listing.update({ where: { id: other.id }, data: { sellerUserId: otherSellerId } });
      await expect(repository.comparison(principal, randomUUID())).rejects.toMatchObject({ code: "NOT_FOUND" });
      await tx.refreshToken.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
      await expect(repository.comparison(principal, candidateId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await tx.refreshToken.update({ where: { id: sessionId }, data: { revokedAt: null } });
      await tx.listing.update({ where: { id: other.id }, data: { cityName: `Test-${randomUUID()}` } });
      expect((await repository.listCandidates(principal, { page: 1, pageSize: 20 })).map((row) => row.id))
        .not.toContain(candidateId);
      await expect(repository.comparison(principal, candidateId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect(await tx.auditLog.count({ where: {
        actorUserId: adminId, action: "ADMIN_DUPLICATE_COMPARISON_VIEWED", entityId: candidateId,
      } })).toBe(2);
      await expect(repository.startReview(principal, candidateId, { listingId: listing.id, reason: "out of scope" }))
        .rejects.toMatchObject({ code: "NOT_FOUND" });
      await tx.listing.update({ where: { id: other.id }, data: { cityName: city } });
      await expect(repository.resolveCandidate(principal, candidateId, {
        status: "DUPLICATE", listingId: listing.id, reason: "human review",
      })).rejects.toMatchObject({ code: "NOT_FOUND" });
      expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("PUBLISHED");
      await repository.startReview(principal, candidateId, { listingId: listing.id, reason: "credible match" });
      await publication.startReview(principal, listing.id);
      await expect(publication.approve(principal, listing.id, 90)).rejects.toMatchObject({
        code: "NOT_FOUND",
      });
      await repository.resolveCandidate(principal, candidateId, {
        status: "DUPLICATE", listingId: listing.id, reason: "private reviewer notes",
      });
      expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("REJECTED");
      const decisions = await repository.listSellerDecisions(sellerId, { page: 1, pageSize: 20 });
      expect(decisions[0].reason).toBe("Confirmed duplicate listing");
      expect(await repository.listSellerDecisions(otherSellerId, { page: 1, pageSize: 20 })).toEqual([]);
      await expect(repository.createAppeal(otherSellerId, listing.id, { candidateId, reason: "not mine" }))
        .rejects.toMatchObject({ code: "NOT_FOUND" });
      const firstAppeal = await repository.createAppeal(sellerId, listing.id, { candidateId, reason: "different unit" });
      await expect(repository.createAppeal(sellerId, listing.id, { candidateId, reason: "again" }))
        .rejects.toMatchObject({ code: "NOT_FOUND" });
      await repository.resolveAppeal(principal, firstAppeal.id, { status: "UPHELD", reason: "evidence insufficient" });
      expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("REJECTED");
      const appeal = await repository.createAppeal(sellerId, listing.id, { candidateId, reason: "additional evidence" });
      await tx.$executeRaw`UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second' WHERE "id" = ${grantId}::uuid`;
      await expect(repository.comparison(principal, candidateId)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(repository.resolveAppeal(principal, appeal.id, {
        status: "OVERTURNED", outcome: "NOT_DUPLICATE", reason: "different unit",
      })).rejects.toMatchObject({ code: "NOT_FOUND" });
      await tx.$executeRaw`UPDATE "admin_access_scopes" SET "expires_at" = NULL WHERE "id" = ${grantId}::uuid`;
      await repository.resolveAppeal(principal, appeal.id, {
        status: "OVERTURNED", outcome: "AUTHORIZED_CO_LISTING", reason: "authority checked",
      });
      expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("PENDING_REVIEW");
      const stored = await tx.$queryRaw`SELECT "review_status" FROM "listing_duplicate_candidates" WHERE "id" = ${candidateId}::uuid`;
      expect(stored[0].review_status).toBe("AUTHORIZED_CO_LISTING");
      const sellerAppeals = await repository.listSellerAppeals(sellerId, { page: 1, pageSize: 20 });
      const overturned = sellerAppeals.find((item) => item.id === appeal.id);
      expect(overturned.status).toBe("OVERTURNED");
      expect(overturned).not.toHaveProperty("reviewReason");
      await publication.startReview(principal, listing.id);
      await publication.approve(principal, listing.id, 90);
      expect((await tx.listing.findUniqueOrThrow({ where: { id: listing.id } })).status).toBe("PUBLISHED");
      expect(await tx.auditLog.count({ where: { actorUserId: adminId, action: "ADMIN_DUPLICATE_APPEAL_RESOLVED" } })).toBe(2);

      const locality = await tx.locality.create({
        data: {
          countryCode: "IN",
          stateCode: "PB",
          cityName: city,
          name: "Synthetic Locality",
          slug: `test-${randomUUID()}`,
        },
      });
      const comparableFields = {
        title: "Synthetic property",
        description: "Synthetic property submitted to exercise duplicate matching.",
        localityId: locality.id,
        price: 1000000n,
        areaValue: "100",
        areaUnit: "MARLA",
        areaBasis: "PLOT",
      };
      await tx.listing.updateMany({
        where: { id: { in: [listing.id, other.id] } },
        data: comparableFields,
      });
      const submitted = await tx.listing.create({
        data: {
          ...common,
          ...comparableFields,
          sellerUserId: sellerId,
          slug: `test-${randomUUID()}`,
          status: "DRAFT",
        },
      });
      await tx.listingAuthorization.create({
        data: {
          listingId: submitted.id,
          submitterUserId: sellerId,
          authorityType: "OWNER",
          status: "APPROVED",
        },
      });
      await tx.listingImage.create({
        data: {
          listingId: submitted.id,
          storageKey: `synthetic-${randomUUID()}`,
          sortOrder: 0,
          perceptualHash: "ffffffffffffffff",
        },
      });
      const submission = await publication.submit(sellerId, submitted.id);
      expect(submission.status).toBe("PENDING_REVIEW");
      const generatedCandidates = await tx.listingDuplicateCandidate.findMany({
        where: {
          OR: [{ listingId: submitted.id }, { candidateListingId: submitted.id }],
        },
      });
      expect(generatedCandidates).toHaveLength(2);
      expect(generatedCandidates.every((candidate) => candidate.reviewStatus === "PENDING")).toBe(true);
      expect(JSON.stringify(generatedCandidates.map((candidate) => candidate.matchedSignals)))
        .not.toContain("storageKey");
      throw rollback;
    }, { timeout: 30_000 });
    throw new Error("Test transaction unexpectedly committed");
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    await client.$disconnect();
  }
}, 40_000);
