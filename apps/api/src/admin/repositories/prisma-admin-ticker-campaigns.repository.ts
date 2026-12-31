import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import {
  type AdminTickerCampaignCreate,
  type AdminTickerCampaignPatch,
  type AdminTickerCampaignQuery,
  type AdminTickerCampaignResponse,
  type TickerCampaignId,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const columns = Prisma.sql`campaign."id", campaign."advertiser", campaign."title_en" AS "titleEn",
  campaign."title_pa" AS "titlePa", campaign."title_hi" AS "titleHi", campaign."href",
  campaign."open_in_new_tab" AS "openInNewTab",
  campaign."starts_at" AS "startsAt", campaign."ends_at" AS "endsAt",
  campaign."status"::text AS "status", campaign."sort_order" AS "sortOrder",
  CASE WHEN campaign."status" = 'SCHEDULED' AND campaign."starts_at" <= statement_timestamp() AND campaign."ends_at" > statement_timestamp() THEN 'ACTIVE'
    WHEN campaign."status" = 'SCHEDULED' AND campaign."ends_at" <= statement_timestamp() THEN 'COMPLETED'
    ELSE campaign."status"::text END AS "displayStatus",
  campaign."created_at" AS "createdAt", campaign."updated_at" AS "updatedAt"`;

@Injectable()
export class PrismaAdminTickerCampaignsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AdminPrincipal, { page, pageSize }: AdminTickerCampaignQuery) {
    return this.prisma.client.$queryRaw<AdminTickerCampaignResponse[]>(Prisma.sql`
      SELECT ${columns} FROM "ticker_campaigns" AS campaign
      WHERE ${adminPermissionPredicate(principal, "CONFIGURATION")}
      ORDER BY campaign."created_at" DESC, campaign."id"
      LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
    `);
  }

  async create(principal: AdminPrincipal, input: AdminTickerCampaignCreate) {
    return this.prisma.client.$transaction(async (tx) => {
      const id = randomUUID();
      const result = await tx.$queryRaw<{ allowed: boolean; id: string | null }[]>(Prisma.sql`
        WITH permission AS (
          SELECT ${adminPermissionPredicate(principal, "CONFIGURATION")} AS allowed
        ), inserted AS (
          INSERT INTO "ticker_campaigns"
            ("id", "advertiser", "title_en", "title_pa", "title_hi", "href", "open_in_new_tab", "starts_at", "ends_at", "status", "sort_order", "created_by_id", "updated_at")
          SELECT ${id}::uuid, ${input.advertiser}, ${input.titleEn}, ${input.titlePa}, ${input.titleHi},
            ${input.href}, ${input.openInNewTab}, ${input.startsAt}::timestamptz, ${input.endsAt}::timestamptz, 'SCHEDULED', ${input.sortOrder},
            ${principal.userId}::uuid, statement_timestamp() FROM permission WHERE allowed
          RETURNING "id"
        )
        SELECT permission.allowed, inserted."id" FROM permission LEFT JOIN inserted ON true
      `);
      if (!result[0]?.allowed) throw new ApplicationError("FORBIDDEN", "Global configuration permission is required");
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_TICKER_CAMPAIGN_CREATED",
          entityType: "TICKER_CAMPAIGN",
          entityId: id,
        },
      });
      const rows = await tx.$queryRaw<AdminTickerCampaignResponse[]>(
        Prisma.sql`SELECT ${columns} FROM "ticker_campaigns" AS campaign WHERE campaign."id" = ${id}::uuid`,
      );
      return rows[0];
    });
  }

  async update(principal: AdminPrincipal, id: string, patch: AdminTickerCampaignPatch) {
    const updated = await this.prisma.client.$transaction(async (tx) => {
      const current = await tx.$queryRaw<{ startsAt: Date; endsAt: Date }[]>(Prisma.sql`
        SELECT campaign."starts_at" AS "startsAt", campaign."ends_at" AS "endsAt"
        FROM "ticker_campaigns" AS campaign
        WHERE campaign."id" = ${id}::uuid AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
      `);
      if (!current[0]) throw new ApplicationError("NOT_FOUND", "Campaign not found or unavailable");
      const startsAt = patch.startsAt ? Date.parse(patch.startsAt) : current[0].startsAt.getTime();
      const endsAt = patch.endsAt ? Date.parse(patch.endsAt) : current[0].endsAt.getTime();
      if (endsAt <= startsAt) throw new ApplicationError("INVALID_INPUT", "End date must be after start date");
      const rows = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE "ticker_campaigns" AS campaign SET
          "advertiser" = COALESCE(${patch.advertiser ?? null}, campaign."advertiser"),
          "title_en" = COALESCE(${patch.titleEn ?? null}, campaign."title_en"),
          "title_pa" = COALESCE(${patch.titlePa ?? null}, campaign."title_pa"),
          "title_hi" = COALESCE(${patch.titleHi ?? null}, campaign."title_hi"),
          "href" = COALESCE(${patch.href ?? null}, campaign."href"),
          "open_in_new_tab" = COALESCE(${patch.openInNewTab ?? null}::boolean, campaign."open_in_new_tab"),
          "starts_at" = COALESCE(${patch.startsAt ?? null}::timestamptz, campaign."starts_at"),
          "ends_at" = COALESCE(${patch.endsAt ?? null}::timestamptz, campaign."ends_at"),
          "sort_order" = COALESCE(${patch.sortOrder ?? null}::integer, campaign."sort_order"),
          "status" = COALESCE(${patch.status ?? null}::ticker_campaign_status, campaign."status"),
          "updated_at" = statement_timestamp()
        WHERE campaign."id" = ${id}::uuid AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
        RETURNING campaign."id"
      `);
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Campaign not found or unavailable");
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_TICKER_CAMPAIGN_UPDATED",
          entityType: "TICKER_CAMPAIGN",
          entityId: id,
        },
      });
      return tx.$queryRaw<AdminTickerCampaignResponse[]>(
        Prisma.sql`SELECT ${columns} FROM "ticker_campaigns" AS campaign WHERE campaign."id" = ${id}::uuid`,
      );
    });
    return updated[0];
  }

  async delete(principal: AdminPrincipal, id: TickerCampaignId["id"]) {
    return this.prisma.client.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        DELETE FROM "ticker_campaigns" AS campaign
        WHERE campaign."id" = ${id}::uuid AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
        RETURNING campaign."id"
      `);
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Campaign not found or unavailable");
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_TICKER_CAMPAIGN_DELETED",
          entityType: "TICKER_CAMPAIGN",
          entityId: id,
        },
      });
      return { id };
    });
  }
}
