import { Injectable } from "@nestjs/common";

import type {
  SavedListingInput,
  SavedListingListQuery,
  SavedListingListResponse,
  SavedListingResponse,
} from "@repo/contracts";
import { ListingImagesService } from "@/listings/listing-images.service.js";
import { toPublicListingSummary } from "@/listings/listing-publication.service.js";
import { PrismaSavedListingsRepository } from "@/listings/repositories/prisma-saved-listings.repository.js";

@Injectable()
export class SavedListingsService {
  constructor(
    private readonly repository: PrismaSavedListingsRepository,
    private readonly images: ListingImagesService,
  ) {}

  async list(userId: string, query: SavedListingListQuery): Promise<SavedListingListResponse> {
    const rows = await this.repository.list(userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        savedAt: row.createdAt.toISOString(),
        listing: toPublicListingSummary(
          row.listing,
          this.images.publicCoverUrl(row.listing.images[0]?.storageKey ?? null),
        ),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async save(userId: string, { listingId }: SavedListingInput): Promise<SavedListingResponse> {
    const row = await this.repository.save(userId, listingId);
    return {
      savedAt: row.createdAt.toISOString(),
      listing: toPublicListingSummary(
        row.listing,
        this.images.publicCoverUrl(row.listing.images[0]?.storageKey ?? null),
      ),
    };
  }

  async remove(userId: string, listingId: string): Promise<void> {
    await this.repository.remove(userId, listingId);
  }
}
