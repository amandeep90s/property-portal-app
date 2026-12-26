import { appendOutboxEvent, LISTING_MEDIA_CLEANUP_REQUESTED_EVENT, type PrismaClient } from "@repo/db";

const EXPIRY_BATCH_SIZE = 500;

export async function expireListings(prisma: PrismaClient): Promise<number> {
  let expiredCount = 0;
  while (true) {
    const expired = await prisma.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; previousStatus: "PUBLISHED" | "PAUSED" }[]>`
        WITH candidates AS (
          SELECT "id", "status"
          FROM "listings"
          WHERE "status" IN ('PUBLISHED', 'PAUSED')
            AND "expires_at" <= statement_timestamp()
            AND "deleted_at" IS NULL
          ORDER BY "expires_at", "id"
          LIMIT ${EXPIRY_BATCH_SIZE}
          FOR UPDATE SKIP LOCKED
        ),
        updated AS (
          UPDATE "listings" AS listing
          SET "status" = 'EXPIRED', "updated_at" = statement_timestamp()
          FROM candidates
          WHERE listing."id" = candidates."id"
          RETURNING listing."id", candidates."status" AS "previousStatus"
        )
        SELECT "id", "previousStatus" FROM updated
      `;
      if (rows.length) {
        await transaction.auditLog.createMany({
          data: rows.map((row) => ({
            action: "LISTING_EXPIRED",
            entityType: "LISTING",
            entityId: row.id,
            metadata: { from: row.previousStatus, to: "EXPIRED" },
          })),
        });
        const imageRows = await transaction.listingImage.findMany({
          where: { listingId: { in: rows.map((row) => row.id) } },
          select: { id: true, listingId: true },
        });
        const imageIdsByListing = new Map<string, string[]>();
        for (const image of imageRows) {
          const ids = imageIdsByListing.get(image.listingId) ?? [];
          ids.push(image.id);
          imageIdsByListing.set(image.listingId, ids);
        }
        for (const row of rows) {
          const imageIds = imageIdsByListing.get(row.id);
          if (!imageIds?.length) continue;
          await appendOutboxEvent(transaction, {
            aggregateType: "LISTING",
            aggregateId: row.id,
            eventType: LISTING_MEDIA_CLEANUP_REQUESTED_EVENT,
            payload: { imageIds, mode: "REMOVE_ALL" },
          });
        }
      }
      return rows.length;
    });
    expiredCount += expired;
    if (expired < EXPIRY_BATCH_SIZE) return expiredCount;
  }
}
