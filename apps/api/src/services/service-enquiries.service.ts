import { Injectable } from "@nestjs/common";

import type {
  ProviderServiceEnquiryListResponse,
  ProviderServiceEnquiryQuery,
  ServiceEnquiryCreateInput,
  ServiceEnquiryResponse,
} from "@repo/contracts";
import { PrismaServiceEnquiriesRepository } from "@/services/repositories/prisma-service-enquiries.repository.js";

@Injectable()
export class ServiceEnquiriesService {
  constructor(private readonly repository: PrismaServiceEnquiriesRepository) {}

  create(serviceId: string, customerUserId: string, input: ServiceEnquiryCreateInput): Promise<ServiceEnquiryResponse> {
    return this.repository.create(serviceId, customerUserId, input);
  }

  async listForProvider(
    providerUserId: string,
    query: ProviderServiceEnquiryQuery,
  ): Promise<ProviderServiceEnquiryListResponse> {
    const rows = await this.repository.listForProvider(providerUserId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }
}
