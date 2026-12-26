import { Injectable } from "@nestjs/common";

import { ADMIN_VISIBLE_LISTING_CONSENT_VERSION, type SellerEnquiryQuery } from "@repo/contracts";
import { Prisma } from "@repo/db";
import { adminPermissionPredicate, type AdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

interface AdminEnquiryRow {
  id: string;
  listingId: string;
  listingSlug: string;
  listingTitle: string;
  customerName: string;
  customerUserId: string | null;
  sellerId: string;
  sellerName: string | null;
  sellerUsername: string | null;
  sellerCapabilities: ("OWNER" | "DEALER")[];
  status: "NEW" | "CONTACTED" | "VIEWING_ARRANGED" | "CLOSED" | "SPAM";
  contactRevealedAt: Date | null;
  createdAt: Date;
}

@Injectable()
export class PrismaAdminEnquiriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: AdminPrincipal, { page, pageSize }: SellerEnquiryQuery): Promise<AdminEnquiryRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<AdminEnquiryRow[]>(Prisma.sql`
        SELECT enquiry."id", listing."id" AS "listingId", listing."slug" AS "listingSlug",
          listing."title" AS "listingTitle", enquiry."customer_name" AS "customerName",
          enquiry."customer_user_id" AS "customerUserId", enquiry."seller_user_id" AS "sellerId",
          profile."full_name" AS "sellerName", profile."username" AS "sellerUsername",
          ARRAY(SELECT role."role"::text FROM "user_roles" AS role
            WHERE role."user_id" = enquiry."seller_user_id" AND role."role" IN ('OWNER', 'DEALER')
            ORDER BY role."role") AS "sellerCapabilities",
          enquiry."seller_response_status" AS "status",
          enquiry."contact_revealed_at" AS "contactRevealedAt", enquiry."created_at" AS "createdAt"
        FROM "enquiries" AS enquiry
        JOIN "listings" AS listing ON listing."id" = enquiry."listing_id"
        LEFT JOIN "user_profiles" AS profile ON profile."user_id" = enquiry."seller_user_id"
        WHERE enquiry."consent" = true
          AND enquiry."admin_access_consent" = true
          AND enquiry."consent_notice_version" = ${ADMIN_VISIBLE_LISTING_CONSENT_VERSION}
          AND ${adminPermissionPredicate(principal, "USER_SUPPORT")}
        ORDER BY enquiry."created_at" DESC, enquiry."id" DESC
        LIMIT ${pageSize + 1} OFFSET ${(page - 1) * pageSize}
      `);
      await transaction.auditLog.create({
        data: {
          actorUserId: principal.userId,
          action: "ADMIN_ENQUIRIES_VIEWED",
          entityType: "ENQUIRY",
          metadata: { page, pageSize, enquiryIds: rows.map((row) => row.id) },
        },
      });
      return rows;
    });
  }
}
