import { randomUUID } from "node:crypto";
import {
  appendOutboxEvent,
  SAVED_SEARCH_ALERT_REQUESTED_EVENT,
  type Prisma,
  type PrismaClient,
} from "@repo/db";

const SAVED_SEARCH_ALERT_BATCH_SIZE = 50;
const SAVED_SEARCH_ALERT_LISTING_LIMIT = 10;
const DAILY_ALERT_INTERVAL_MS = 24 * 60 * 60 * 1000;
const WEEKLY_ALERT_INTERVAL_MS = 7 * DAILY_ALERT_INTERVAL_MS;

interface DueSavedSearch {
  id: string;
  userId: string;
  criteria: unknown;
  alertFrequency: "DAILY" | "WEEKLY";
  lastCheckedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface AlertListing {
  id: string;
}

async function findMatchingListings(
  transaction: Prisma.TransactionClient,
  criteria: unknown,
  since: Date,
  now: Date,
): Promise<AlertListing[]> {
  const criteriaJson = JSON.stringify(criteria);
  if (criteriaJson === undefined) {
    throw new Error("Saved-search criteria could not be serialized");
  }

  return transaction.$queryRaw<AlertListing[]>`
    SELECT listing."id"
    FROM "listings" AS listing
    JOIN "users" AS seller ON seller."id" = listing."seller_user_id"
    WHERE listing."status" = 'PUBLISHED'
      AND listing."deleted_at" IS NULL
      AND listing."published_at" > ${since}
      AND (listing."expires_at" IS NULL OR listing."expires_at" > ${now})
      AND seller."status" = 'ACTIVE' AND seller."deleted_at" IS NULL
      AND (${criteriaJson}::jsonb->>'purpose' IS NULL
        OR listing."purpose"::text = ${criteriaJson}::jsonb->>'purpose')
      AND (${criteriaJson}::jsonb->>'propertyTypeId' IS NULL
        OR listing."property_type_id" = (${criteriaJson}::jsonb->>'propertyTypeId')::uuid)
      AND (${criteriaJson}::jsonb->>'countryCode' IS NULL
        OR listing."country_code" = ${criteriaJson}::jsonb->>'countryCode')
      AND (${criteriaJson}::jsonb->>'stateCode' IS NULL
        OR listing."state_code" = ${criteriaJson}::jsonb->>'stateCode')
      AND (${criteriaJson}::jsonb->>'cityName' IS NULL
        OR lower(listing."city_name") = lower(${criteriaJson}::jsonb->>'cityName'))
      AND (${criteriaJson}::jsonb->>'localityId' IS NULL
        OR listing."locality_id" = (${criteriaJson}::jsonb->>'localityId')::uuid)
      AND (${criteriaJson}::jsonb->>'minPrice' IS NULL
        OR listing."price" >= (${criteriaJson}::jsonb->>'minPrice')::bigint)
      AND (${criteriaJson}::jsonb->>'maxPrice' IS NULL
        OR listing."price" <= (${criteriaJson}::jsonb->>'maxPrice')::bigint)
      AND (${criteriaJson}::jsonb->>'bedrooms' IS NULL
        OR listing."bedrooms" = (${criteriaJson}::jsonb->>'bedrooms')::integer)
    ORDER BY listing."published_at" DESC, listing."id" DESC
    LIMIT ${SAVED_SEARCH_ALERT_LISTING_LIMIT}
  `;
}

export async function dispatchDueSavedSearchAlerts(
  prisma: PrismaClient,
  now = new Date(),
): Promise<number> {
  const dailyCutoff = new Date(now.getTime() - DAILY_ALERT_INTERVAL_MS);
  const weeklyCutoff = new Date(now.getTime() - WEEKLY_ALERT_INTERVAL_MS);

  return prisma.$transaction(async (transaction) => {
    const searches = await transaction.$queryRaw<DueSavedSearch[]>`
      SELECT saved_search."id", saved_search."user_id" AS "userId",
        saved_search."criteria", saved_search."alert_frequency" AS "alertFrequency",
        saved_search."last_checked_at" AS "lastCheckedAt",
        saved_search."created_at" AS "createdAt",
        saved_search."updated_at" AS "updatedAt"
      FROM "saved_searches" AS saved_search
      JOIN "users" AS account ON account."id" = saved_search."user_id"
      WHERE saved_search."alert_frequency" IN ('DAILY', 'WEEKLY')
        AND account."status" = 'ACTIVE' AND account."deleted_at" IS NULL
        AND account."email" IS NOT NULL AND account."email_verified_at" IS NOT NULL
        AND COALESCE(saved_search."last_checked_at", saved_search."created_at")
          <= CASE
            WHEN saved_search."alert_frequency" = 'DAILY' THEN ${dailyCutoff}::timestamptz
            ELSE ${weeklyCutoff}::timestamptz
          END
      ORDER BY COALESCE(saved_search."last_checked_at", saved_search."created_at"),
        saved_search."id"
      LIMIT ${SAVED_SEARCH_ALERT_BATCH_SIZE}
      FOR UPDATE OF saved_search SKIP LOCKED
    `;

    let queuedCount = 0;
    for (const search of searches) {
      const since = search.lastCheckedAt ?? search.createdAt;
      const listings = await findMatchingListings(
        transaction,
        search.criteria,
        since,
        now,
      );
      await transaction.$executeRaw`
        UPDATE "saved_searches"
        SET "last_checked_at" = ${now}
        WHERE "id" = ${search.id}::uuid
          AND "alert_frequency" = ${search.alertFrequency}::alert_frequency
      `;
      if (listings.length === 0) continue;

      const notificationId = randomUUID();
      await transaction.notification.create({
        data: {
          id: notificationId,
          userId: search.userId,
          channel: "EMAIL",
          type: "SAVED_SEARCH_ALERT",
          payload: {
            savedSearchId: search.id,
            alertFrequency: search.alertFrequency,
            criteriaUpdatedAt: search.updatedAt.toISOString(),
            listingIds: listings.map((listing) => listing.id),
          },
        },
      });
      await appendOutboxEvent(transaction, {
        aggregateType: "NOTIFICATION",
        aggregateId: notificationId,
        eventType: SAVED_SEARCH_ALERT_REQUESTED_EVENT,
        payload: { notificationId },
      });
      queuedCount += 1;
    }

    return queuedCount;
  });
}
