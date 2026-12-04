import { ForbiddenException } from "@nestjs/common";
import { Prisma, type AdminPermission } from "@repo/db";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";

export interface AdminPrincipal {
  userId: string;
  adminSessionId: string;
}

export function requireAdminPrincipal(principal: AuthPrincipal): AdminPrincipal {
  if (!principal.adminSessionId) {
    throw new ForbiddenException("An admin MFA session is required");
  }
  return { userId: principal.userId, adminSessionId: principal.adminSessionId };
}

export function validAdminSession(principal: AdminPrincipal): Prisma.Sql {
  return Prisma.sql`
    EXISTS (
      SELECT 1
      FROM "users" AS admin_user
      JOIN "user_roles" AS admin_role
        ON admin_role."user_id" = admin_user."id" AND admin_role."role" = 'ADMIN'
      JOIN "admin_mfa_credentials" AS credential
        ON credential."user_id" = admin_user."id" AND credential."enabled_at" IS NOT NULL
      JOIN "refresh_tokens" AS admin_session
        ON admin_session."user_id" = admin_user."id"
        AND admin_session."id" = ${principal.adminSessionId}::uuid
        AND admin_session."is_admin_mfa" = true
        AND admin_session."revoked_at" IS NULL
        AND admin_session."expires_at" > statement_timestamp()
      WHERE admin_user."id" = ${principal.userId}::uuid
        AND admin_user."status" = 'ACTIVE'
        AND admin_user."email_verified_at" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM "user_roles" AS other_role
          WHERE other_role."user_id" = admin_user."id" AND other_role."role" <> 'ADMIN'
        )
    )
  `;
}

export interface AdminCityColumns {
  countryCode: Prisma.Sql;
  stateCode: Prisma.Sql;
  cityName: Prisma.Sql;
}

export function validGrantScope(): Prisma.Sql {
  return Prisma.sql`(
    (grant_scope."scope_type" = 'GLOBAL'
      AND grant_scope."country_code" IS NULL
      AND grant_scope."state_code" IS NULL
      AND grant_scope."city_name" IS NULL)
    OR
    (grant_scope."scope_type" = 'CITY'
      AND length(trim(grant_scope."country_code")) = 2
      AND length(trim(grant_scope."state_code")) > 0
      AND length(trim(grant_scope."city_name")) > 0)
  )`;
}

export function adminPermissionPredicate(
  principal: AdminPrincipal,
  permission: AdminPermission,
  city?: AdminCityColumns,
): Prisma.Sql {
  const cityMatch = city
    ? Prisma.sql`OR (
        grant_scope."scope_type" = 'CITY'
        AND grant_scope."country_code" = ${city.countryCode}
        AND grant_scope."state_code" = ${city.stateCode}
        AND grant_scope."city_name" = ${city.cityName}
      )`
    : Prisma.empty;

  return Prisma.sql`
    ${validAdminSession(principal)}
    AND EXISTS (
      SELECT 1 FROM "admin_access_scopes" AS grant_scope
      WHERE grant_scope."user_id" = ${principal.userId}::uuid
        AND grant_scope."permission" = ${permission}::admin_permission
        AND (grant_scope."expires_at" IS NULL OR grant_scope."expires_at" > statement_timestamp())
        AND ${validGrantScope()}
        AND (grant_scope."scope_type" = 'GLOBAL' ${cityMatch})
    )
  `;
}
