import { Injectable } from "@nestjs/common";

import type { ListingDuplicateReportCreate, ListingDuplicateReportResponse } from "@repo/contracts";
import { PrismaListingReportsRepository } from "@/listings/repositories/prisma-listing-reports.repository.js";

@Injectable()
export class ListingReportsService {
  constructor(private readonly repository: PrismaListingReportsRepository) {}

  async create(
    listingId: string,
    input: ListingDuplicateReportCreate,
    reporterUserId?: string,
  ): Promise<ListingDuplicateReportResponse> {
    const row = await this.repository.create(listingId, input, reporterUserId);
    return { ...row, createdAt: row.createdAt.toISOString() };
  }
}
