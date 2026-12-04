import { Injectable } from "@nestjs/common";
import { Prisma, type AdminPermission } from "@repo/db";
import {
  type AdminPrincipal,
  validAdminSession,
  validGrantScope,
} from "@/modules/admin/admin-authorization.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

export interface AdminGrantRow {
  permission: AdminPermission | null;
  scopeType: "GLOBAL" | "CITY" | null;
  countryCode: string | null;
  stateCode: string | null;
  cityName: string | null;
  expiresAt: Date | null;
}

@Injectable()
export class PrismaAdminAccessRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveGrants(principal: AdminPrincipal): Promise<AdminGrantRow[]> {
    return this.prisma.client.$queryRaw<AdminGrantRow[]>(Prisma.sql`
      SELECT grant_scope."permission" AS "permission",
        grant_scope."scope_type" AS "scopeType",
        grant_scope."country_code" AS "countryCode",
        grant_scope."state_code" AS "stateCode",
        grant_scope."city_name" AS "cityName",
        grant_scope."expires_at" AS "expiresAt"
      FROM "users" AS admin_user
      LEFT JOIN "admin_access_scopes" AS grant_scope
        ON grant_scope."user_id" = admin_user."id"
        AND (grant_scope."expires_at" IS NULL OR grant_scope."expires_at" > statement_timestamp())
        AND ${validGrantScope()}
      WHERE admin_user."id" = ${principal.userId}::uuid
        AND ${validAdminSession(principal)}
      ORDER BY grant_scope."permission", grant_scope."scope_type", grant_scope."city_name"
    `);
  }
}
