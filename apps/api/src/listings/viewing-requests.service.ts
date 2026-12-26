import { Injectable } from "@nestjs/common";

import {
  type ViewingRequestCreateInput,
  type ViewingRequestCustomerStatusInput,
  type ViewingRequestCustomerStatusResponse,
  type ViewingRequestListQuery,
  type ViewingRequestListResponse,
  type ViewingRequestResponse,
  type ViewingRequestStatusInput,
  type ViewingRequestStatusResponse,
  viewingRequestTimeWindowsSchema,
} from "@repo/contracts";
import { PrismaViewingRequestsRepository } from "@/listings/repositories/prisma-viewing-requests.repository.js";

type ViewingRequestRow = {
  id: string;
  listing: { id: string; slug: string; title: string };
  requestedTimeWindows: unknown;
  status: ViewingRequestResponse["status"];
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class ViewingRequestsService {
  constructor(private readonly repository: PrismaViewingRequestsRepository) {}

  async create(
    customerUserId: string,
    listingId: string,
    input: ViewingRequestCreateInput,
  ): Promise<ViewingRequestResponse> {
    return this.toResponse(await this.repository.create(customerUserId, listingId, input));
  }

  async listForCustomer(customerUserId: string, query: ViewingRequestListQuery): Promise<ViewingRequestListResponse> {
    return this.toListResponse(await this.repository.listForCustomer(customerUserId, query), query);
  }

  async listForSeller(sellerUserId: string, query: ViewingRequestListQuery): Promise<ViewingRequestListResponse> {
    return this.toListResponse(await this.repository.listForSeller(sellerUserId, query), query);
  }

  async updateStatus(
    sellerUserId: string,
    id: string,
    input: ViewingRequestStatusInput,
  ): Promise<ViewingRequestStatusResponse> {
    const row = await this.repository.updateStatus(sellerUserId, id, input);
    return { id: row.id, status: input.status, updatedAt: row.updatedAt.toISOString() };
  }

  async updateCustomerStatus(
    customerUserId: string,
    id: string,
    input: ViewingRequestCustomerStatusInput,
  ): Promise<ViewingRequestCustomerStatusResponse> {
    const row = await this.repository.updateCustomerStatus(customerUserId, id, input);
    return { id: row.id, status: input.status, updatedAt: row.updatedAt.toISOString() };
  }

  private toListResponse(rows: ViewingRequestRow[], query: ViewingRequestListQuery): ViewingRequestListResponse {
    return {
      items: rows.slice(0, query.pageSize).map((row) => this.toResponse(row)),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  private toResponse(row: ViewingRequestRow): ViewingRequestResponse {
    return {
      id: row.id,
      listing: row.listing,
      requestedTimeWindows: viewingRequestTimeWindowsSchema.parse(row.requestedTimeWindows),
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
