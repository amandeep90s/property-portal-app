import type { PrismaClient } from "@repo/db";

const EXPIRY_BATCH_SIZE = 500;

export async function expireGoods(prisma: PrismaClient): Promise<number> {
  let expiredCount = 0;
  while (true) {
    const expired = await prisma.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        { id: string; previousStatus: "PUBLISHED" | "PAUSED" }[]
      >`
        WITH candidates AS (
          SELECT "id", "status"
          FROM "goods_listings"
          WHERE "status" IN ('PUBLISHED', 'PAUSED')
            AND "expires_at" <= statement_timestamp()
            AND "deleted_at" IS NULL
          ORDER BY "expires_at", "id"
          LIMIT ${EXPIRY_BATCH_SIZE}
          FOR UPDATE SKIP LOCKED
        ),
        updated AS (
          UPDATE "goods_listings" AS listing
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
            action: "GOODS_LISTING_EXPIRED",
            entityType: "GOODS_LISTING",
            entityId: row.id,
            metadata: { from: row.previousStatus, to: "EXPIRED" },
          })),
        });
      }
      return rows.length;
    });
    expiredCount += expired;
    if (expired < EXPIRY_BATCH_SIZE) return expiredCount;
  }
}
