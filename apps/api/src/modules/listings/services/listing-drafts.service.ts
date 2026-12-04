import { Injectable } from "@nestjs/common";
import type {
  ListingDraftInput,
  ListingDraftListQuery,
  ListingDraftListResponse,
  ListingDraftPatch,
  ListingDraftResponse,
  LocalityListResponse,
  LocalityQuery,
  PropertyTypeListResponse,
  PropertyTypeQuery,
} from "@repo/contracts";
import { z } from "zod";
import {
  PrismaListingDraftsRepository,
  type ListingDraftRow,
} from "@/modules/listings/repositories/prisma-listing-drafts.repository.js";

@Injectable()
export class ListingDraftsService {
  constructor(private readonly repository: PrismaListingDraftsRepository) {}

  async propertyTypes(query: PropertyTypeQuery): Promise<PropertyTypeListResponse> {
    const rows = await this.repository.listPropertyTypes(query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        purposes: row.purposes.map((item) => item.purpose),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async localities(query: LocalityQuery): Promise<LocalityListResponse> {
    const rows = await this.repository.listLocalities(query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => {
        const aliases = z.array(z.string()).safeParse(row.aliases);
        if (!aliases.success) throw new Error("Stored locality aliases are invalid");
        return {
          id: row.id,
          name: row.name,
          slug: row.slug,
          aliases: aliases.data,
          postalCode: row.postalCode,
        };
      }),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async create(userId: string, input: ListingDraftInput): Promise<ListingDraftResponse> {
    return this.toResponse(await this.repository.create(userId, input));
  }

  async list(
    userId: string,
    { page, pageSize }: ListingDraftListQuery,
  ): Promise<ListingDraftListResponse> {
    const rows = await this.repository.list(userId, page, pageSize);
    return {
      items: rows.slice(0, pageSize).map((row) => this.toResponse(row)),
      page,
      pageSize,
      hasMore: rows.length > pageSize,
    };
  }

  async find(userId: string, id: string): Promise<ListingDraftResponse> {
    return this.toResponse(await this.repository.find(userId, id));
  }

  async update(
    userId: string,
    id: string,
    patch: ListingDraftPatch,
  ): Promise<ListingDraftResponse> {
    return this.toResponse(await this.repository.update(userId, id, patch));
  }

  private toResponse(row: ListingDraftRow): ListingDraftResponse {
    if (row.status !== "DRAFT") throw new Error("Expected a listing draft");
    return {
      id: row.id,
      slug: row.slug,
      status: "DRAFT",
      title: row.title,
      description: row.description,
      purpose: row.purpose,
      propertyTypeId: row.propertyTypeId,
      countryCode: row.countryCode,
      countryName: row.countryName,
      stateCode: row.stateCode,
      stateName: row.stateName,
      cityName: row.cityName,
      localityId: row.localityId,
      address: row.address,
      price: row.price?.toString() ?? null,
      priceType: row.priceType,
      negotiable: row.negotiable,
      areaValue: row.areaValue?.toString() ?? null,
      areaUnit: row.areaUnit,
      areaBasis: row.areaBasis,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      furnishing: row.furnishing,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
