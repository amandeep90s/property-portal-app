import { Injectable } from "@nestjs/common";

import {
  type SavedSearchCreateInput,
  savedSearchCriteriaSchema,
  type SavedSearchListQuery,
  type SavedSearchListResponse,
  type SavedSearchResponse,
  type SavedSearchUpdateInput,
} from "@repo/contracts";
import { PrismaSavedSearchesRepository } from "@/listings/repositories/prisma-saved-searches.repository.js";

type SavedSearchRow = {
  id: string;
  criteria: unknown;
  alertFrequency: "OFF" | "DAILY" | "WEEKLY";
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class SavedSearchesService {
  constructor(private readonly repository: PrismaSavedSearchesRepository) {}

  async list(userId: string, query: SavedSearchListQuery): Promise<SavedSearchListResponse> {
    const rows = await this.repository.list(userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => this.toResponse(row)),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async create(userId: string, input: SavedSearchCreateInput): Promise<SavedSearchResponse> {
    return this.toResponse(await this.repository.create(userId, input));
  }

  async update(userId: string, id: string, input: SavedSearchUpdateInput): Promise<SavedSearchResponse> {
    return this.toResponse(await this.repository.update(userId, id, input));
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.repository.remove(userId, id);
  }

  private toResponse(row: SavedSearchRow): SavedSearchResponse {
    return {
      id: row.id,
      criteria: savedSearchCriteriaSchema.parse(row.criteria),
      alertFrequency: row.alertFrequency,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
