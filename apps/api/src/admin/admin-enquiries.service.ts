import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { AdminEnquiryListResponse, SellerEnquiryQuery } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminEnquiriesRepository } from "@/admin/repositories/prisma-admin-enquiries.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminEnquiriesService {
  constructor(
    private readonly repository: PrismaAdminEnquiriesRepository,
    private readonly config: ConfigService,
  ) {}

  async list(principal: AuthPrincipal, query: SellerEnquiryQuery): Promise<AdminEnquiryListResponse> {
    const admin = requireAdminPrincipal(principal);
    if (this.config.get<string>("ADMIN_ENQUIRIES_ENABLED") !== "true") {
      throw new ServiceUnavailableException("Admin enquiry access is unavailable");
    }
    const rows = await this.repository.list(admin, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        listing: { id: row.listingId, slug: row.listingSlug, title: row.listingTitle },
        customerName: row.customerName,
        customerUserId: row.customerUserId,
        seller: {
          id: row.sellerId,
          name: row.sellerName,
          username: row.sellerUsername,
          capabilities: row.sellerCapabilities,
        },
        status: row.status,
        contactRevealedAt: row.contactRevealedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }
}
