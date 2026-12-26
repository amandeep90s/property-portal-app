import { Injectable } from "@nestjs/common";

import type { SavedListingListQuery } from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import {
  publicListingSelect,
  publicListingWhere,
} from "@/listings/repositories/prisma-listing-publication.repository.js";

@Injectable()
export class PrismaSavedListingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: SavedListingListQuery) {
    return this.prisma.client.savedListing.findMany({
      where: {
        userId,
        listing: { is: publicListingWhere(new Date()) },
      },
      select: {
        createdAt: true,
        listing: { select: publicListingSelect },
      },
      orderBy: [{ createdAt: "desc" }, { listingId: "desc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
    });
  }

  async save(userId: string, listingId: string) {
    return this.prisma.client.$transaction(async (transaction) => {
      const listing = await transaction.listing.findFirst({
        where: { id: listingId, ...publicListingWhere(new Date()) },
        select: { id: true },
      });
      if (!listing) throw new ApplicationError("NOT_FOUND", "Listing not found");

      return transaction.savedListing.upsert({
        where: { userId_listingId: { userId, listingId } },
        create: { userId, listingId },
        update: {},
        select: {
          createdAt: true,
          listing: { select: publicListingSelect },
        },
      });
    });
  }

  async remove(userId: string, listingId: string): Promise<void> {
    await this.prisma.client.savedListing.deleteMany({
      where: { userId, listingId },
    });
  }
}
