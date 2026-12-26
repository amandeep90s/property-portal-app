import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import {
  type AdminCatalogQuery,
  type AdminLocalityCreate,
  type AdminLocalityPatch,
  adminLocalityResponseSchema,
  type AdminPropertyTypeCreate,
  type AdminPropertyTypePatch,
  type AdminPropertyTypeResponse,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type LocalityRow = {
  id: string;
  countryCode: string;
  stateCode: string;
  cityName: string;
  name: string;
  slug: string;
  aliases: unknown;
  postalCode: string | null;
  isActive: boolean;
};

const localityCity = {
  countryCode: Prisma.sql`locality."country_code"`,
  stateCode: Prisma.sql`locality."state_code"`,
  cityName: Prisma.sql`locality."city_name"`,
};
const localityColumns = Prisma.sql`
  locality."id", locality."country_code" AS "countryCode", locality."state_code" AS "stateCode",
  locality."city_name" AS "cityName", locality."name", locality."slug", locality."aliases",
  locality."postal_code" AS "postalCode", locality."is_active" AS "isActive"
`;
const typeColumns = Prisma.sql`
  property_type."id", property_type."name", property_type."slug",
  property_type."sort_order" AS "sortOrder", property_type."is_active" AS "isActive",
  ARRAY(SELECT purpose."purpose"::text FROM "property_type_purposes" AS purpose
    WHERE purpose."property_type_id" = property_type."id" ORDER BY purpose."purpose"::text) AS "purposes"
`;

@Injectable()
export class PrismaAdminCatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listPropertyTypes(principal: AdminPrincipal, { page, pageSize }: AdminCatalogQuery) {
    return this.prisma.client.$queryRaw<AdminPropertyTypeResponse[]>(Prisma.sql`
      SELECT ${typeColumns} FROM "property_types" AS property_type
      WHERE ${adminPermissionPredicate(principal, "CONFIGURATION")}
      ORDER BY property_type."sort_order", property_type."id"
      LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
    `);
  }

  async createPropertyType(
    principal: AdminPrincipal,
    input: AdminPropertyTypeCreate,
  ): Promise<AdminPropertyTypeResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const id = randomUUID();
      const result = await tx.$queryRaw<{ allowed: boolean; id: string | null }[]>(Prisma.sql`
        WITH permission AS (
          SELECT ${adminPermissionPredicate(principal, "CONFIGURATION")} AS allowed
        ), inserted AS (
          INSERT INTO "property_types" ("id", "name", "slug", "sort_order", "is_active", "updated_at")
          SELECT ${id}::uuid, ${input.name}, ${input.slug}, ${input.sortOrder}, ${input.isActive},
            statement_timestamp() FROM permission WHERE allowed
          ON CONFLICT ("slug") DO NOTHING RETURNING "id"
        )
        SELECT permission.allowed, inserted."id" FROM permission LEFT JOIN inserted ON true
      `);
      if (!result[0]?.allowed) {
        throw new ApplicationError("FORBIDDEN", "Global configuration permission is required");
      }
      if (!result[0].id) throw new ApplicationError("CONFLICT", "Property type slug already exists");
      await tx.propertyTypePurpose.createMany({
        data: input.purposes.map((purpose) => ({ propertyTypeId: id, purpose })),
      });
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PROPERTY_TYPE_CREATED",
          entityType: "PROPERTY_TYPE",
          entityId: id,
        },
      });
      return { id, ...input, purposes: [...input.purposes].sort() };
    });
  }

  async updatePropertyType(
    principal: AdminPrincipal,
    id: string,
    patch: AdminPropertyTypePatch,
  ): Promise<AdminPropertyTypeResponse> {
    return this.prisma.client.$transaction(async (tx) => {
      const updated = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        UPDATE "property_types" AS property_type SET
          "name" = COALESCE(${patch.name ?? null}, property_type."name"),
          "sort_order" = COALESCE(${patch.sortOrder ?? null}::integer, property_type."sort_order"),
          "is_active" = COALESCE(${patch.isActive ?? null}::boolean, property_type."is_active"),
          "updated_at" = statement_timestamp()
        WHERE property_type."id" = ${id}::uuid
          AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
        RETURNING property_type."id"
      `);
      if (!updated[0]) throw new ApplicationError("NOT_FOUND", "Property type not found or unavailable");
      if (patch.purposes) {
        const dependent = await tx.listing.findFirst({
          where: { propertyTypeId: id, purpose: { notIn: patch.purposes } },
          select: { id: true },
        });
        if (dependent) throw new ApplicationError("CONFLICT", "A listing uses a purpose being removed");
        await tx.propertyTypePurpose.deleteMany({
          where: { propertyTypeId: id, purpose: { notIn: patch.purposes } },
        });
        await tx.propertyTypePurpose.createMany({
          data: patch.purposes.map((purpose) => ({ propertyTypeId: id, purpose })),
          skipDuplicates: true,
        });
      }
      const rows = await tx.$queryRaw<AdminPropertyTypeResponse[]>(Prisma.sql`
        SELECT ${typeColumns} FROM "property_types" AS property_type
        WHERE property_type."id" = ${id}::uuid
          AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
      `);
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Property type not found or unavailable");
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_PROPERTY_TYPE_UPDATED",
          entityType: "PROPERTY_TYPE",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort() },
        },
      });
      return rows[0];
    });
  }

  async listLocalities(principal: AdminPrincipal, { page, pageSize }: AdminCatalogQuery) {
    return this.prisma.client.$queryRaw<LocalityRow[]>(Prisma.sql`
      SELECT ${localityColumns} FROM "localities" AS locality
      WHERE ${adminPermissionPredicate(principal, "CONFIGURATION", localityCity)}
      ORDER BY locality."country_code", locality."state_code", locality."city_name",
        locality."name", locality."id"
      LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
    `);
  }

  async createLocality(principal: AdminPrincipal, input: AdminLocalityCreate): Promise<LocalityRow> {
    return this.prisma.client.$transaction(async (tx) => {
      const id = randomUUID();
      const city = {
        countryCode: Prisma.sql`${input.countryCode}`,
        stateCode: Prisma.sql`${input.stateCode}`,
        cityName: Prisma.sql`${input.cityName}`,
      };
      const result = await tx.$queryRaw<{ allowed: boolean; id: string | null }[]>(Prisma.sql`
        WITH permission AS (
          SELECT ${adminPermissionPredicate(principal, "CONFIGURATION", city)} AS allowed
        ), inserted AS (
          INSERT INTO "localities"
            ("id", "country_code", "state_code", "city_name", "name", "slug", "aliases",
              "postal_code", "is_active", "updated_at")
          SELECT ${id}::uuid, ${input.countryCode}, ${input.stateCode}, ${input.cityName},
            ${input.name}, ${input.slug}, ${JSON.stringify(input.aliases)}::jsonb, ${input.postalCode},
            ${input.isActive}, statement_timestamp() FROM permission WHERE allowed
          ON CONFLICT ("country_code", "state_code", "city_name", "slug") DO NOTHING RETURNING "id"
        )
        SELECT permission.allowed, inserted."id" FROM permission LEFT JOIN inserted ON true
      `);
      if (!result[0]?.allowed) {
        throw new ApplicationError("FORBIDDEN", "Configuration permission for this city is required");
      }
      if (!result[0].id) throw new ApplicationError("CONFLICT", "Locality slug already exists in this city");
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LOCALITY_CREATED",
          entityType: "LOCALITY",
          entityId: id,
        },
      });
      return { id, ...input };
    });
  }

  async updateLocality(principal: AdminPrincipal, id: string, patch: AdminLocalityPatch): Promise<LocalityRow> {
    return this.prisma.client.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<LocalityRow[]>(Prisma.sql`
        UPDATE "localities" AS locality SET
          "name" = COALESCE(${patch.name ?? null}, locality."name"),
          "aliases" = CASE WHEN ${patch.aliases !== undefined}
            THEN ${JSON.stringify(patch.aliases ?? [])}::jsonb ELSE locality."aliases" END,
          "postal_code" = CASE WHEN ${patch.postalCode !== undefined}
            THEN ${patch.postalCode ?? null} ELSE locality."postal_code" END,
          "is_active" = COALESCE(${patch.isActive ?? null}::boolean, locality."is_active"),
          "updated_at" = statement_timestamp()
        WHERE locality."id" = ${id}::uuid
          AND ${adminPermissionPredicate(principal, "CONFIGURATION", localityCity)}
        RETURNING ${localityColumns}
      `);
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Locality not found or unavailable");
      const result = adminLocalityResponseSchema.parse(rows[0]);
      await tx.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_LOCALITY_UPDATED",
          entityType: "LOCALITY",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort() },
        },
      });
      return result;
    });
  }
}
