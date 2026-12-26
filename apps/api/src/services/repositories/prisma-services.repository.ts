import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import type {
  AdminServiceDecision,
  AdminServicesQuery,
  ServiceCategoryAdminCreate,
  ServiceCategoryAdminPatch,
  ServiceCreateInput,
  ServiceListQuery,
  ServiceUpdateInput,
} from "@repo/contracts";
import {
  adminServiceResponseSchema,
  providerServiceResponseSchema,
  publicServiceResponseSchema,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import {
  adminPermissionPredicate,
  type AdminPrincipal,
  validAdminSession,
  validGrantScope,
} from "@/admin/admin-authorization.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type Transaction = Prisma.TransactionClient;
type ServiceStatus = "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "REJECTED" | "ARCHIVED";

const serviceSelect = {
  id: true,
  title: true,
  description: true,
  priceType: true,
  startingPrice: true,
  serviceArea: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, slug: true, icon: true } },
  provider: {
    select: {
      profile: {
        select: {
          username: true,
          fullName: true,
          businessName: true,
          cityName: true,
        },
      },
    },
  },
} as const;

type ServiceRecord = Prisma.ServiceGetPayload<{ select: typeof serviceSelect }>;

interface PublicServiceRow {
  id: string;
  title: string;
  description: string;
  priceType: string;
  startingPrice: bigint | null;
  serviceArea: unknown;
  createdAt: Date;
  updatedAt: Date;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  categoryIcon: string | null;
  username: string;
  fullName: string;
  businessName: string | null;
  cityName: string;
}

interface AdminServiceRow extends PublicServiceRow {
  providerUserId: string;
  status: ServiceStatus;
}

const publicServiceColumns = Prisma.sql`
  service."id", service."title", service."description",
  service."price_type"::text AS "priceType",
  service."starting_price" AS "startingPrice",
  service."service_area" AS "serviceArea",
  service."created_at" AS "createdAt", service."updated_at" AS "updatedAt",
  category."id" AS "categoryId", category."name" AS "categoryName",
  category."slug" AS "categorySlug", category."icon" AS "categoryIcon",
  provider_profile."username", provider_profile."full_name" AS "fullName",
  provider_profile."business_name" AS "businessName",
  provider_profile."city_name" AS "cityName"
`;

@Injectable()
export class PrismaServicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories() {
    return this.prisma.client.serviceCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, slug: true, icon: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    });
  }

  async listPublic(query: ServiceListQuery) {
    const rows = await this.prisma.client.$queryRaw<PublicServiceRow[]>(Prisma.sql`
      SELECT ${publicServiceColumns}
      FROM "services" AS service
      JOIN "service_categories" AS category ON category."id" = service."category_id"
      JOIN "users" AS provider ON provider."id" = service."provider_user_id"
      JOIN "user_profiles" AS provider_profile ON provider_profile."user_id" = provider."id"
      WHERE service."status" = 'PUBLISHED'
        AND service."deleted_at" IS NULL
        AND category."is_active" = true
        AND provider."status" = 'ACTIVE'
        AND provider."deleted_at" IS NULL
        AND EXISTS (
          SELECT 1 FROM "user_roles" AS provider_role
          WHERE provider_role."user_id" = provider."id"
            AND provider_role."role" = 'SERVICE_PROVIDER'
        )
        AND EXISTS (
          SELECT 1 FROM "user_verifications" AS identity
          WHERE identity."user_id" = provider."id"
            AND identity."verification_type" = 'IDENTITY'
            AND identity."status" = 'VERIFIED'
            AND (identity."expires_at" IS NULL OR identity."expires_at" > statement_timestamp())
        )
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(service."service_area"->'localityIds') AS area("id")
          JOIN "localities" AS locality ON locality."id" = area."id"::uuid
          WHERE locality."is_active" = true
        )
        ${query.categoryId ? Prisma.sql`AND service."category_id" = ${query.categoryId}::uuid` : Prisma.empty}
        ${
          query.localityId
            ? Prisma.sql`
              AND service."service_area" @> ${JSON.stringify({ localityIds: [query.localityId] })}::jsonb
              AND EXISTS (
                SELECT 1 FROM "localities" AS requested_locality
                WHERE requested_locality."id" = ${query.localityId}::uuid
                  AND requested_locality."is_active" = true
              )
            `
            : Prisma.empty
        }
      ORDER BY service."created_at" DESC, service."id" DESC
      LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
    `);
    return rows.map(toPublicService);
  }

  async getPublic(id: string) {
    const rows = await this.prisma.client.$queryRaw<PublicServiceRow[]>(Prisma.sql`
      SELECT ${publicServiceColumns}
      FROM "services" AS service
      JOIN "service_categories" AS category ON category."id" = service."category_id"
      JOIN "users" AS provider ON provider."id" = service."provider_user_id"
      JOIN "user_profiles" AS provider_profile ON provider_profile."user_id" = provider."id"
      WHERE service."id" = ${id}::uuid
        AND service."status" = 'PUBLISHED'
        AND service."deleted_at" IS NULL
        AND category."is_active" = true
        AND provider."status" = 'ACTIVE'
        AND provider."deleted_at" IS NULL
        AND EXISTS (
          SELECT 1 FROM "user_roles" AS provider_role
          WHERE provider_role."user_id" = provider."id"
            AND provider_role."role" = 'SERVICE_PROVIDER'
        )
        AND EXISTS (
          SELECT 1 FROM "user_verifications" AS identity
          WHERE identity."user_id" = provider."id"
            AND identity."verification_type" = 'IDENTITY'
            AND identity."status" = 'VERIFIED'
            AND (identity."expires_at" IS NULL OR identity."expires_at" > statement_timestamp())
        )
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements_text(service."service_area"->'localityIds') AS area("id")
          JOIN "localities" AS locality ON locality."id" = area."id"::uuid
          WHERE locality."is_active" = true
        )
    `);
    return rows[0] ? toPublicService(rows[0]) : null;
  }

  async listForProvider(userId: string, page: number, pageSize: number) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertServiceProvider(transaction, userId);
      const rows = await transaction.service.findMany({
        where: { providerUserId: userId, deletedAt: null },
        select: serviceSelect,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
      });
      const rejectedIds = rows.filter((row) => row.status === "REJECTED").map((row) => row.id);
      const auditRows = rejectedIds.length
        ? await transaction.auditLog.findMany({
            where: {
              entityType: "SERVICE",
              entityId: { in: rejectedIds },
              action: "ADMIN_SERVICE_REJECTED",
            },
            select: { entityId: true, metadata: true },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          })
        : [];
      const reasonByService = new Map<string, string>();
      for (const audit of auditRows) {
        if (audit.entityId && !reasonByService.has(audit.entityId) && isRecord(audit.metadata)) {
          const reason = audit.metadata.reason;
          if (typeof reason === "string") reasonByService.set(audit.entityId, reason);
        }
      }
      return rows.map((row) =>
        toProviderService(row, row.status === "REJECTED" ? (reasonByService.get(row.id) ?? null) : null),
      );
    });
  }

  async create(userId: string, input: ServiceCreateInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertServiceProvider(transaction, userId);
      await this.assertActiveCategory(transaction, input.categoryId);
      await this.assertActiveLocalities(transaction, input.serviceArea.localityIds);
      assertPrice(input.priceType, input.startingPrice);

      const row = await transaction.service.create({
        data: {
          providerUserId: userId,
          categoryId: input.categoryId,
          title: input.title,
          description: input.description,
          priceType: input.priceType,
          startingPrice: toBigInt(input.startingPrice),
          serviceArea: { localityIds: input.serviceArea.localityIds },
        },
        select: serviceSelect,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SERVICE_CREATED",
          entityType: "SERVICE",
          entityId: row.id,
          metadata: { categoryId: input.categoryId },
        },
      });
      return toProviderService(row, null);
    });
  }

  async update(userId: string, id: string, patch: ServiceUpdateInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertServiceProvider(transaction, userId);
      const existingRows = await transaction.$queryRaw<
        {
          id: string;
          status: ServiceStatus;
          categoryId: string;
          priceType: string;
          startingPrice: bigint | null;
        }[]
      >`
        SELECT "id", "status"::text AS "status", "category_id" AS "categoryId",
          "price_type"::text AS "priceType", "starting_price" AS "startingPrice"
        FROM "services"
        WHERE "id" = ${id}::uuid AND "provider_user_id" = ${userId}::uuid
          AND "deleted_at" IS NULL
        FOR UPDATE
      `;
      const existing = existingRows[0];
      if (!existing) throw new ApplicationError("NOT_FOUND", "Service not found");
      if (existing.status === "PENDING_REVIEW" || existing.status === "ARCHIVED") {
        throw new ApplicationError("CONFLICT", "This service cannot be edited in its current status");
      }

      const categoryId = patch.categoryId ?? existing.categoryId;
      const priceType = patch.priceType ?? existing.priceType;
      const startingPrice =
        patch.startingPrice === undefined ? safeNumber(existing.startingPrice) : patch.startingPrice;
      assertPrice(priceType, startingPrice);
      if (patch.categoryId) await this.assertActiveCategory(transaction, categoryId);
      if (patch.serviceArea) await this.assertActiveLocalities(transaction, patch.serviceArea.localityIds);

      const row = await transaction.service.update({
        where: { id },
        data: {
          ...(patch.categoryId ? { categoryId: patch.categoryId } : {}),
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.description !== undefined ? { description: patch.description } : {}),
          ...(patch.priceType ? { priceType: patch.priceType } : {}),
          ...(patch.startingPrice !== undefined ? { startingPrice: toBigInt(patch.startingPrice) } : {}),
          ...(patch.serviceArea ? { serviceArea: { localityIds: patch.serviceArea.localityIds } } : {}),
          status: "DRAFT",
        },
        select: serviceSelect,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SERVICE_UPDATED",
          entityType: "SERVICE",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort(), previousStatus: existing.status },
        },
      });
      return toProviderService(row, null);
    });
  }

  async submit(userId: string, id: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertServiceProvider(transaction, userId);
      const services = await transaction.$queryRaw<
        { id: string; status: string; categoryId: string; serviceArea: unknown }[]
      >`
        SELECT "id", "status", "category_id" AS "categoryId", "service_area" AS "serviceArea"
        FROM "services"
        WHERE "id" = ${id}::uuid AND "provider_user_id" = ${userId}::uuid
          AND "deleted_at" IS NULL
        FOR UPDATE
      `;
      const service = services[0];
      if (!service) throw new ApplicationError("NOT_FOUND", "Service not found");
      if (service.status !== "DRAFT" && service.status !== "REJECTED") {
        throw new ApplicationError("CONFLICT", "Only draft or rejected services can be submitted");
      }
      await this.assertActiveCategory(transaction, service.categoryId);
      const area = parseServiceArea(service.serviceArea);
      await this.assertActiveLocalities(transaction, area.localityIds);
      await this.assertVerifiedIdentity(transaction, userId);

      const updated = await transaction.service.update({
        where: { id },
        data: { status: "PENDING_REVIEW" },
        select: { id: true, status: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SERVICE_SUBMITTED",
          entityType: "SERVICE",
          entityId: id,
          metadata: { from: service.status, to: "PENDING_REVIEW" },
        },
      });
      return updated;
    });
  }

  async delete(userId: string, id: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertServiceProvider(transaction, userId);
      const services = await transaction.$queryRaw<{ id: string; status: string }[]>`
        SELECT "id", "status" FROM "services"
        WHERE "id" = ${id}::uuid AND "provider_user_id" = ${userId}::uuid
          AND "deleted_at" IS NULL
        FOR UPDATE
      `;
      const service = services[0];
      if (!service) throw new ApplicationError("NOT_FOUND", "Service not found");
      if (service.status === "PENDING_REVIEW") {
        throw new ApplicationError("CONFLICT", "A service under review cannot be removed");
      }
      await transaction.service.update({
        where: { id },
        data: { deletedAt: new Date(), status: "ARCHIVED" },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SERVICE_ARCHIVED",
          entityType: "SERVICE",
          entityId: id,
          metadata: { previousStatus: service.status },
        },
      });
      return { id };
    });
  }

  async listForModeration(principal: AdminPrincipal, query: AdminServicesQuery) {
    return this.prisma.client
      .$queryRaw<AdminServiceRow[]>(
        Prisma.sql`
      SELECT ${publicServiceColumns}, service."provider_user_id" AS "providerUserId",
        service."status"::text AS "status"
      FROM "services" AS service
      JOIN "service_categories" AS category ON category."id" = service."category_id"
      JOIN "users" AS provider ON provider."id" = service."provider_user_id"
      JOIN "user_profiles" AS provider_profile ON provider_profile."user_id" = provider."id"
      WHERE service."status" = 'PENDING_REVIEW'
        AND service."deleted_at" IS NULL
        AND provider."status" = 'ACTIVE'
        AND provider."deleted_at" IS NULL
        AND ${serviceModerationPermissionPredicate(principal)}
      ORDER BY service."created_at" ASC, service."id" ASC
      LIMIT ${query.pageSize + 1} OFFSET ${(query.page - 1) * query.pageSize}
    `,
      )
      .then((rows) => rows.map(toAdminService));
  }

  async decide(principal: AdminPrincipal, id: string, decision: AdminServiceDecision) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          id: string;
          status: string;
          eligibleToPublish: boolean;
        }[]
      >(Prisma.sql`
        SELECT service."id", service."status",
          provider."status" = 'ACTIVE'
          AND provider."deleted_at" IS NULL
          AND category."is_active" = true
          AND EXISTS (
            SELECT 1 FROM "user_roles" AS provider_role
            WHERE provider_role."user_id" = provider."id"
              AND provider_role."role" = 'SERVICE_PROVIDER'
          )
          AND NOT EXISTS (
            SELECT 1 FROM "user_roles" AS admin_role
            WHERE admin_role."user_id" = provider."id" AND admin_role."role" = 'ADMIN'
          )
          AND EXISTS (
            SELECT 1 FROM "user_verifications" AS identity
            WHERE identity."user_id" = provider."id"
              AND identity."verification_type" = 'IDENTITY'
              AND identity."status" = 'VERIFIED'
              AND (identity."expires_at" IS NULL OR identity."expires_at" > statement_timestamp())
          )
          AND EXISTS (
            SELECT 1
            FROM jsonb_array_elements_text(service."service_area"->'localityIds') AS area("id")
            JOIN "localities" AS locality ON locality."id" = area."id"::uuid
            WHERE locality."is_active" = true
          ) AS "eligibleToPublish"
        FROM "services" AS service
        JOIN "users" AS provider ON provider."id" = service."provider_user_id"
        JOIN "service_categories" AS category ON category."id" = service."category_id"
        JOIN "user_profiles" AS provider_profile
          ON provider_profile."user_id" = service."provider_user_id"
        WHERE service."id" = ${id}::uuid
          AND service."deleted_at" IS NULL
          AND ${serviceModerationPermissionPredicate(principal)}
        FOR UPDATE OF service
      `);
      const service = rows[0];
      if (!service) throw new ApplicationError("NOT_FOUND", "Service not found");
      if (service.status !== "PENDING_REVIEW") {
        throw new ApplicationError("CONFLICT", "Only services pending review can be decided");
      }
      if (decision.status === "PUBLISHED" && !service.eligibleToPublish) {
        throw new ApplicationError("CONFLICT", "The provider's verification or service eligibility has changed");
      }
      const updated = await transaction.service.update({
        where: { id },
        data: { status: decision.status },
        select: { id: true, status: true, updatedAt: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: decision.status === "PUBLISHED" ? "ADMIN_SERVICE_PUBLISHED" : "ADMIN_SERVICE_REJECTED",
          entityType: "SERVICE",
          entityId: id,
          metadata: {
            from: service.status,
            to: decision.status,
            ...(decision.status === "REJECTED" ? { reason: decision.reason } : {}),
          },
        },
      });
      return updated;
    });
  }

  async listAdminCategories(principal: AdminPrincipal, page: number, pageSize: number) {
    return this.prisma.client.$queryRaw<
      {
        id: string;
        name: string;
        slug: string;
        icon: string | null;
        isActive: boolean;
      }[]
    >(Prisma.sql`
      SELECT category."id", category."name", category."slug", category."icon",
        category."is_active" AS "isActive"
      FROM "service_categories" AS category
      WHERE ${adminPermissionPredicate(principal, "CONFIGURATION")}
      ORDER BY category."name", category."id"
      LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
    `);
  }

  async createCategory(principal: AdminPrincipal, input: ServiceCategoryAdminCreate) {
    return this.prisma.client.$transaction(async (transaction) => {
      const id = randomUUID();
      const results = await transaction.$queryRaw<{ allowed: boolean; id: string | null }[]>(Prisma.sql`
        WITH permission AS (
          SELECT ${adminPermissionPredicate(principal, "CONFIGURATION")} AS allowed
        ), inserted AS (
          INSERT INTO "service_categories" ("id", "name", "slug", "icon", "is_active", "updated_at")
          SELECT ${id}::uuid, ${input.name}, ${input.slug}, ${input.icon}, ${input.isActive},
            statement_timestamp() FROM permission WHERE allowed
          ON CONFLICT ("slug") DO NOTHING RETURNING "id"
        )
        SELECT permission.allowed, inserted."id" FROM permission LEFT JOIN inserted ON true
      `);
      if (!results[0]?.allowed) {
        throw new ApplicationError("FORBIDDEN", "Global configuration permission is required");
      }
      if (!results[0].id) throw new ApplicationError("CONFLICT", "Service category slug already exists");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_SERVICE_CATEGORY_CREATED",
          entityType: "SERVICE_CATEGORY",
          entityId: id,
        },
      });
      return { id, ...input };
    });
  }

  async updateCategory(principal: AdminPrincipal, id: string, patch: ServiceCategoryAdminPatch) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        {
          id: string;
          name: string;
          slug: string;
          icon: string | null;
          isActive: boolean;
        }[]
      >(Prisma.sql`
        UPDATE "service_categories" AS category SET
          "name" = COALESCE(${patch.name ?? null}, category."name"),
          "icon" = CASE WHEN ${patch.icon !== undefined}
            THEN ${patch.icon ?? null} ELSE category."icon" END,
          "is_active" = COALESCE(${patch.isActive ?? null}::boolean, category."is_active"),
          "updated_at" = statement_timestamp()
        WHERE category."id" = ${id}::uuid
          AND ${adminPermissionPredicate(principal, "CONFIGURATION")}
        RETURNING category."id", category."name", category."slug", category."icon",
          category."is_active" AS "isActive"
      `);
      if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Service category not found or unavailable");
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_SERVICE_CATEGORY_UPDATED",
          entityType: "SERVICE_CATEGORY",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort() },
        },
      });
      return rows[0];
    });
  }

  private async assertServiceProvider(transaction: Transaction, userId: string): Promise<void> {
    const rows = await transaction.$queryRaw<
      {
        status: string;
        deletedAt: Date | null;
        emailVerifiedAt: Date | null;
        hasProfile: boolean;
        hasCapability: boolean;
        isAdmin: boolean;
      }[]
    >`
      SELECT user_account."status", user_account."deleted_at" AS "deletedAt",
        user_account."email_verified_at" AS "emailVerifiedAt",
        EXISTS (
          SELECT 1 FROM "user_profiles" AS profile WHERE profile."user_id" = user_account."id"
        ) AS "hasProfile",
        EXISTS (
          SELECT 1 FROM "user_roles" AS role
          WHERE role."user_id" = user_account."id" AND role."role" = 'SERVICE_PROVIDER'
        ) AS "hasCapability",
        EXISTS (
          SELECT 1 FROM "user_roles" AS role
          WHERE role."user_id" = user_account."id" AND role."role" = 'ADMIN'
        ) AS "isAdmin"
      FROM "users" AS user_account
      WHERE user_account."id" = ${userId}::uuid
      FOR SHARE OF user_account
    `;
    const user = rows[0];
    if (!user || user.status !== "ACTIVE" || user.deletedAt || !user.emailVerifiedAt) {
      throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
    }
    if (!user.hasCapability || user.isAdmin) {
      throw new ApplicationError("CAPABILITY_REQUIRED", "A service-provider capability is required");
    }
    if (!user.hasProfile) {
      throw new ApplicationError("INVALID_INPUT", "Create a profile before managing provider services");
    }
  }

  private async assertActiveCategory(transaction: Transaction, categoryId: string): Promise<void> {
    const category = await transaction.serviceCategory.findFirst({
      where: { id: categoryId, isActive: true },
      select: { id: true },
    });
    if (!category) throw new ApplicationError("INVALID_INPUT", "Select an active service category");
  }

  private async assertActiveLocalities(transaction: Transaction, localityIds: string[]): Promise<void> {
    const localities = await transaction.locality.findMany({
      where: { id: { in: localityIds }, isActive: true },
      select: { id: true },
    });
    if (localities.length !== localityIds.length) {
      throw new ApplicationError("INVALID_INPUT", "Choose active service-area localities");
    }
  }

  private async assertVerifiedIdentity(transaction: Transaction, userId: string): Promise<void> {
    const rows = await transaction.$queryRaw<{ verified: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM "user_verifications" AS identity
        WHERE identity."user_id" = ${userId}::uuid
          AND identity."verification_type" = 'IDENTITY'
          AND identity."status" = 'VERIFIED'
          AND (identity."expires_at" IS NULL OR identity."expires_at" > statement_timestamp())
      ) AS "verified"
    `;
    if (!rows[0]?.verified) {
      throw new ApplicationError(
        "INVALID_INPUT",
        "Complete identity verification before submitting a provider service",
        [{ path: "identityVerification", message: "Verified identity is required" }],
      );
    }
  }
}

function toBigInt(value: number | null): bigint | null {
  return value === null ? null : BigInt(value);
}

function safeNumber(value: bigint | null): number | null {
  if (value === null) return null;
  const result = Number(value);
  if (!Number.isSafeInteger(result)) throw new Error("Stored service price exceeds the supported range");
  return result;
}

function assertPrice(priceType: string, startingPrice: number | null): void {
  if (priceType === "QUOTE" && startingPrice !== null) {
    throw new ApplicationError("INVALID_INPUT", "Quote-based services cannot specify a starting price");
  }
}

function parseServiceArea(value: unknown): { localityIds: string[] } {
  if (typeof value !== "object" || value === null || !("localityIds" in value)) {
    throw new Error("Stored service area has an invalid shape");
  }
  const localityIds = value.localityIds;
  if (!Array.isArray(localityIds)) throw new Error("Stored service area has an invalid shape");
  const validIds = localityIds.filter((id): id is string => typeof id === "string");
  if (validIds.length !== localityIds.length) {
    throw new Error("Stored service area has an invalid shape");
  }
  return { localityIds: validIds };
}

function toPublicService(row: PublicServiceRow) {
  return publicServiceResponseSchema.parse({
    id: row.id,
    title: row.title,
    description: row.description,
    priceType: row.priceType,
    startingPrice: safeNumber(row.startingPrice),
    serviceArea: parseServiceArea(row.serviceArea),
    category: {
      id: row.categoryId,
      name: row.categoryName,
      slug: row.categorySlug,
      icon: row.categoryIcon,
    },
    provider: {
      username: row.username,
      fullName: row.fullName,
      businessName: row.businessName,
      cityName: row.cityName,
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function toProviderService(row: ServiceRecord, moderationReason: string | null) {
  const profile = row.provider.profile;
  if (!profile) throw new Error("Service provider profile is missing");
  return providerServiceResponseSchema.parse({
    ...toPublicService({
      id: row.id,
      title: row.title,
      description: row.description,
      priceType: row.priceType,
      startingPrice: row.startingPrice,
      serviceArea: row.serviceArea,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      categoryId: row.category.id,
      categoryName: row.category.name,
      categorySlug: row.category.slug,
      categoryIcon: row.category.icon,
      username: profile.username,
      fullName: profile.fullName,
      businessName: profile.businessName,
      cityName: profile.cityName,
    }),
    status: row.status,
    moderationReason,
  });
}

function toAdminService(row: AdminServiceRow) {
  return adminServiceResponseSchema.parse({
    ...toPublicService(row),
    providerUserId: row.providerUserId,
    status: row.status,
    moderationReason: null,
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function serviceModerationPermissionPredicate(principal: AdminPrincipal): Prisma.Sql {
  return Prisma.sql`
    ${validAdminSession(principal)}
    AND EXISTS (
      SELECT 1 FROM "admin_access_scopes" AS grant_scope
      WHERE grant_scope."user_id" = ${principal.userId}::uuid
        AND grant_scope."permission" = 'LISTING_MODERATION'::admin_permission
        AND (grant_scope."expires_at" IS NULL OR grant_scope."expires_at" > statement_timestamp())
        AND ${validGrantScope()}
        AND (
          grant_scope."scope_type" = 'GLOBAL'
          OR (
            grant_scope."scope_type" = 'CITY'
            AND jsonb_typeof(service."service_area"->'localityIds') = 'array'
            AND jsonb_array_length(service."service_area"->'localityIds') > 0
            AND NOT EXISTS (
              SELECT 1
              FROM jsonb_array_elements_text(service."service_area"->'localityIds') AS area("id")
              LEFT JOIN "localities" AS service_locality
                ON service_locality."id" = area."id"::uuid
              WHERE service_locality."id" IS NULL
                OR service_locality."country_code" IS DISTINCT FROM grant_scope."country_code"
                OR service_locality."state_code" IS DISTINCT FROM grant_scope."state_code"
                OR service_locality."city_name" IS DISTINCT FROM grant_scope."city_name"
            )
          )
        )
    )
  `;
}
