import { randomUUID } from "node:crypto";

import { Injectable } from "@nestjs/common";

import type { ProviderServiceEnquiryQuery, ServiceEnquiryCreateInput } from "@repo/contracts";
import { appendOutboxEvent, Prisma, SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type Transaction = Prisma.TransactionClient;

type CreatedServiceEnquiryRow = {
  id: string;
  createdAt: Date;
};

type ProviderServiceEnquiryRow = {
  id: string;
  serviceId: string;
  serviceTitle: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  message: string | null;
  createdAt: Date;
};

@Injectable()
export class PrismaServiceEnquiriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(serviceId: string, customerUserId: string, input: ServiceEnquiryCreateInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      const customers = await transaction.$queryRaw<
        {
          status: string;
          email: string | null;
          emailVerifiedAt: Date | null;
          phone: string | null;
          phoneVerifiedAt: Date | null;
        }[]
      >`
        SELECT account."status", account."email",
          account."email_verified_at" AS "emailVerifiedAt",
          account."phone", account."phone_verified_at" AS "phoneVerifiedAt"
        FROM "users" account
        WHERE account."id" = ${customerUserId}::uuid
          AND account."deleted_at" IS NULL
        FOR SHARE OF account
      `;
      const customer = customers[0];
      if (!customer || customer.status !== "ACTIVE") {
        throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      }

      const customerEmail = customer.emailVerifiedAt && customer.email ? customer.email : null;
      const customerPhone =
        customer.phoneVerifiedAt && customer.phone && /^\+[1-9]\d{7,14}$/.test(customer.phone) ? customer.phone : null;
      if (!customerEmail && !customerPhone) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Verify an email address or phone number before contacting a service provider",
        );
      }

      const services = await transaction.$queryRaw<{ providerUserId: string }[]>`
        SELECT service."provider_user_id" AS "providerUserId"
        FROM "services" service
        JOIN "users" provider ON provider."id" = service."provider_user_id"
        WHERE service."id" = ${serviceId}::uuid
          AND service."status" = 'PUBLISHED'
          AND service."deleted_at" IS NULL
          AND provider."status" = 'ACTIVE'
          AND provider."deleted_at" IS NULL
          AND provider."email_verified_at" IS NOT NULL
          AND provider."email" IS NOT NULL
        FOR SHARE OF service, provider
      `;
      const service = services[0];
      if (!service) throw new ApplicationError("NOT_FOUND", "Service not found");
      if (service.providerUserId === customerUserId) {
        throw new ApplicationError("FORBIDDEN", "You cannot enquire about your own service");
      }

      const nowRows = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
      const now = nowRows[0]?.now;
      if (!now) throw new Error("Could not read database time");

      const enquiryId = randomUUID();
      const inserted = await transaction.$queryRaw<CreatedServiceEnquiryRow[]>`
        INSERT INTO "service_enquiries" (
          "id", "service_id", "provider_user_id", "customer_user_id",
          "message", "consent", "consent_at", "consent_notice_version", "created_at"
        ) VALUES (
          ${enquiryId}::uuid, ${serviceId}::uuid, ${service.providerUserId}::uuid,
          ${customerUserId}::uuid, ${input.message ?? null}, true, ${now},
          ${input.consentNoticeVersion}, ${now}
        )
        RETURNING "id", "created_at" AS "createdAt"
      `;
      const enquiry = inserted[0];
      if (!enquiry) throw new Error("Could not create service enquiry");

      const notification = await transaction.notification.create({
        data: {
          userId: service.providerUserId,
          channel: "EMAIL",
          type: "SERVICE_ENQUIRY_RECEIVED",
          payload: { serviceEnquiryId: enquiry.id },
        },
        select: { id: true },
      });
      await appendOutboxEvent(transaction, {
        aggregateType: "SERVICE_ENQUIRY",
        aggregateId: enquiry.id,
        eventType: SERVICE_ENQUIRY_NOTIFICATION_REQUESTED_EVENT,
        payload: { notificationId: notification.id },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: customerUserId,
          action: "SERVICE_ENQUIRY_CREATED",
          entityType: "SERVICE_ENQUIRY",
          entityId: enquiry.id,
          metadata: { serviceId, providerUserId: service.providerUserId },
        },
      });

      return {
        id: enquiry.id,
        serviceId,
        createdAt: enquiry.createdAt.toISOString(),
      };
    });
  }

  async listForProvider(providerUserId: string, query: ProviderServiceEnquiryQuery) {
    return this.prisma.client.$transaction(async (transaction) => {
      await this.assertProvider(transaction, providerUserId);
      const rows = await transaction.$queryRaw<ProviderServiceEnquiryRow[]>`
        SELECT enquiry."id", enquiry."service_id" AS "serviceId",
          service."title" AS "serviceTitle",
          COALESCE(NULLIF(profile."full_name", ''), 'Customer') AS "customerName",
          CASE WHEN customer."email_verified_at" IS NOT NULL
            THEN customer."email" ELSE NULL END AS "customerEmail",
          CASE WHEN customer."phone_verified_at" IS NOT NULL
              AND customer."phone" ~ '^\\+[1-9][0-9]{7,14}$'
            THEN customer."phone" ELSE NULL END AS "customerPhone",
          enquiry."message", enquiry."created_at" AS "createdAt"
        FROM "service_enquiries" enquiry
        JOIN "services" service ON service."id" = enquiry."service_id"
        JOIN "users" customer ON customer."id" = enquiry."customer_user_id"
        LEFT JOIN "user_profiles" profile ON profile."user_id" = customer."id"
        WHERE enquiry."provider_user_id" = ${providerUserId}::uuid
          AND enquiry."consent" = true
          AND customer."status" = 'ACTIVE'
          AND customer."deleted_at" IS NULL
        ORDER BY enquiry."created_at" DESC, enquiry."id" DESC
        LIMIT ${query.pageSize + 1}
        OFFSET ${(query.page - 1) * query.pageSize}
      `;
      await transaction.auditLog.create({
        data: {
          actorUserId: providerUserId,
          action: "PROVIDER_SERVICE_ENQUIRIES_VIEWED",
          entityType: "SERVICE_ENQUIRY",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            enquiryIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  private async assertProvider(transaction: Transaction, providerUserId: string): Promise<void> {
    const users = await transaction.$queryRaw<
      { status: string; emailVerifiedAt: Date | null; deletedAt: Date | null }[]
    >`
      SELECT "status", "email_verified_at" AS "emailVerifiedAt", "deleted_at" AS "deletedAt"
      FROM "users"
      WHERE "id" = ${providerUserId}::uuid
      FOR SHARE
    `;
    const user = users[0];
    if (!user || user.status !== "ACTIVE" || user.deletedAt || !user.emailVerifiedAt) {
      throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
    }

    const roles = await transaction.$queryRaw<{ role: string }[]>`
      SELECT "role" FROM "user_roles" WHERE "user_id" = ${providerUserId}::uuid FOR SHARE
    `;
    if (roles.some(({ role }) => role === "ADMIN") || !roles.some(({ role }) => role === "SERVICE_PROVIDER")) {
      throw new ApplicationError("CAPABILITY_REQUIRED", "A service-provider capability is required");
    }

    const profiles = await transaction.$queryRaw<{ userId: string }[]>`
      SELECT "user_id" AS "userId" FROM "user_profiles"
      WHERE "user_id" = ${providerUserId}::uuid
      FOR SHARE
    `;
    if (!profiles[0]) {
      throw new ApplicationError("CAPABILITY_REQUIRED", "A service-provider profile is required");
    }
  }
}
