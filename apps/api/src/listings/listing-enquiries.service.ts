import { Injectable } from "@nestjs/common";

import type {
  EnquiryCreateInput,
  EnquiryCreateResponse,
  SellerEnquiryListResponse,
  SellerEnquiryQuery,
  SellerEnquiryStatusInput,
  SellerEnquiryStatusResponse,
} from "@repo/contracts";
import { PrismaListingEnquiriesRepository } from "@/listings/repositories/prisma-listing-enquiries.repository.js";

@Injectable()
export class ListingEnquiriesService {
  constructor(private readonly repository: PrismaListingEnquiriesRepository) {}

  async create(slug: string, input: EnquiryCreateInput, customerUserId?: string): Promise<EnquiryCreateResponse> {
    const row = await this.repository.create(slug, input, customerUserId);
    return { ...row, contactRevealedAt: row.contactRevealedAt.toISOString() };
  }

  async listForSeller(userId: string, query: SellerEnquiryQuery): Promise<SellerEnquiryListResponse> {
    const rows = await this.repository.listForSeller(userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        listing: row.listing,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        customerEmail: row.customerEmail,
        message: row.message,
        status: row.sellerResponseStatus,
        contactRevealedAt: row.contactRevealedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async updateStatus(
    userId: string,
    id: string,
    input: SellerEnquiryStatusInput,
  ): Promise<SellerEnquiryStatusResponse> {
    const row = await this.repository.updateStatus(userId, id, input);
    return {
      id: row.id,
      status: input.status,
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
