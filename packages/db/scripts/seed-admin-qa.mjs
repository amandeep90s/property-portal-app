import { assertLocalDatabase } from "./local-db.mjs";

assertLocalDatabase();
const { createPrismaClient } = await import("@repo/db");
const client = createPrismaClient(process.env.DATABASE_URL);
const ids = {
  owner: "aa000000-0000-4000-8000-000000000001",
  dealer: "aa000000-0000-4000-8000-000000000002",
  customer: "aa000000-0000-4000-8000-000000000004",
  pending: "ad000000-0000-4000-8000-000000000003",
  rejected: "ad000000-0000-4000-8000-000000000004",
  published: "ad000000-0000-4000-8000-000000000006",
  candidate: "cafe0000-0000-4000-8000-000000000001",
  decidedCandidate: "cafe0000-0000-4000-8000-000000000002",
  appeal: "cafe0000-0000-4000-8000-000000000003",
  review: "cafe0000-0000-4000-8000-000000000004",
  report: "cafe0000-0000-4000-8000-000000000005",
  supportUser: "cafe0000-0000-4000-8000-000000000006",
  privacyRequest: "cafe0000-0000-4000-8000-000000000007",
};

try {
  await client.$transaction(async (tx) => {
    const users = await tx.user.findMany({
      where: { id: { in: [ids.owner, ids.dealer, ids.customer] } },
      select: { id: true, email: true },
    });
    const expectedUsers = [
      [ids.owner, "demo-owner@example.test"],
      [ids.dealer, "demo-dealer@example.test"],
      [ids.customer, "demo-customer@example.test"],
    ];
    if (
      expectedUsers.some(
        ([id, email]) =>
          !users.some((user) => user.id === id && user.email === email),
      )
    ) {
      throw new Error(
        "Expected synthetic demo accounts are missing. Seed the local demo data first.",
      );
    }
    const listings = await tx.listing.findMany({
      where: { id: { in: [ids.pending, ids.rejected, ids.published] } },
      select: {
        id: true,
        slug: true,
        sellerUserId: true,
        duplicateMatchRevision: true,
        status: true,
      },
    });
    const expectedListings = [
      [ids.pending, "demo-owner-in-review", ids.owner],
      [ids.rejected, "demo-owner-rejected", ids.owner],
      [ids.published, "demo-dealer-published", ids.dealer],
    ];
    if (
      expectedListings.some(
        ([id, slug, sellerUserId]) =>
          !listings.some(
            (listing) =>
              listing.id === id &&
              listing.slug === slug &&
              listing.sellerUserId === sellerUserId,
          ),
      )
    )
      throw new Error(
        "Expected synthetic demo listings are missing or have changed ownership.",
      );
    const listing = (id) => listings.find((item) => item.id === id);
    const candidateData = (id, first, second) => ({
      id,
      listingId: first,
      candidateListingId: second,
      firstMatchRevision: listing(first).duplicateMatchRevision,
      secondMatchRevision: listing(second).duplicateMatchRevision,
      similarityScore: "0.5000",
      matchedSignals: {},
    });
    // Insert once. Re-running preserves any decisions already made in the UI.
    await tx.listingDuplicateCandidate.createMany({
      data: [
        candidateData(ids.candidate, ids.pending, ids.published),
        {
          ...candidateData(ids.decidedCandidate, ids.rejected, ids.published),
          reviewStatus: "DUPLICATE",
          rejectedListingId: ids.rejected,
          reviewReason: "Synthetic QA duplicate decision",
          reviewedAt: new Date(),
        },
      ],
      skipDuplicates: true,
    });
    const decided = await tx.listingDuplicateCandidate.findUnique({
      where: { id: ids.decidedCandidate },
    });
    const candidate = await tx.listingDuplicateCandidate.findUnique({
      where: { id: ids.candidate },
    });
    if (
      !decided ||
      decided.listingId !== ids.rejected ||
      decided.candidateListingId !== ids.published ||
      !candidate ||
      candidate.listingId !== ids.pending ||
      candidate.candidateListingId !== ids.published
    ) {
      throw new Error("Synthetic candidate IDs conflict with existing data.");
    }
    await tx.listingDuplicateAppeal.createMany({
      data: [
        {
          id: ids.appeal,
          candidateId: ids.decidedCandidate,
          listingId: ids.rejected,
          sellerId: ids.owner,
          reason: "Synthetic QA appeal for a separate unit.",
        },
      ],
      skipDuplicates: true,
    });
    await tx.review.createMany({
      data: [
        {
          id: ids.review,
          reviewerUserId: ids.customer,
          reviewedUserId: ids.dealer,
          contextType: "LISTING",
          contextId: ids.published,
          listingId: ids.published,
          rating: 4,
          review: "Synthetic QA review for moderation testing.",
        },
      ],
      skipDuplicates: true,
    });
    await tx.report.createMany({
      data: [
        {
          id: ids.report,
          reporterUserId: ids.customer,
          targetType: "LISTING",
          targetId: ids.pending,
          reason: "OTHER",
          description: "Synthetic QA report for moderation testing.",
        },
      ],
      skipDuplicates: true,
    });
    await tx.user.createMany({
      data: [
        {
          id: ids.supportUser,
          email: "admin-qa-support@example.test",
          status: "ACTIVE",
          emailVerifiedAt: new Date(),
        },
      ],
      skipDuplicates: true,
    });
    const supportUser = await tx.user.findUnique({
      where: { id: ids.supportUser },
    });
    if (
      !supportUser ||
      supportUser.email !== "admin-qa-support@example.test" ||
      supportUser.passwordHash
    ) {
      throw new Error(
        "Synthetic support user ID conflicts with existing data.",
      );
    }
    await tx.user.updateMany({
      where: {
        id: ids.supportUser,
        email: "admin-qa-support@example.test",
        passwordHash: null,
        emailVerifiedAt: null,
      },
      data: { emailVerifiedAt: new Date() },
    });
    await tx.privacyRequest.createMany({
      data: [
        {
          id: ids.privacyRequest,
          userId: ids.supportUser,
          requestType: "ACCESS",
          details: "Synthetic QA privacy request for support workflow testing.",
        },
      ],
      skipDuplicates: true,
    });
    const appeal = await tx.listingDuplicateAppeal.findUnique({
      where: { id: ids.appeal },
    });
    const review = await tx.review.findUnique({ where: { id: ids.review } });
    const report = await tx.report.findUnique({ where: { id: ids.report } });
    const privacy = await tx.privacyRequest.findUnique({
      where: { id: ids.privacyRequest },
    });
    if (
      !appeal ||
      appeal.candidateId !== ids.decidedCandidate ||
      appeal.sellerId !== ids.owner ||
      !review ||
      review.reviewerUserId !== ids.customer ||
      review.listingId !== ids.published ||
      !report ||
      report.reporterUserId !== ids.customer ||
      report.targetId !== ids.pending ||
      !privacy ||
      privacy.userId !== ids.supportUser
    ) {
      throw new Error("Synthetic QA record IDs conflict with existing data.");
    }
  });
  console.log(
    "Local synthetic admin QA fixtures are ready. Existing decisions were preserved.",
  );
} finally {
  await client.$disconnect();
}
