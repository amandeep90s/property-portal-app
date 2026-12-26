import { Injectable } from "@nestjs/common";

import type {
  DuplicateAppealCreate,
  DuplicateAppealDecision,
  DuplicateAppealListResponse,
  DuplicateAppealQuery,
  DuplicateCandidateComparisonResponse,
  DuplicateCandidateDecision,
  DuplicateCandidateListResponse,
  DuplicateCandidateQuery,
  DuplicatePageQuery,
  DuplicateSellerAppealListResponse,
  DuplicateSellerDecisionListResponse,
  DuplicateStartReview,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";
import { PrismaListingDuplicatesRepository } from "@/listings/repositories/prisma-listing-duplicates.repository.js";

@Injectable()
export class ListingDuplicatesService {
  constructor(
    private readonly repository: PrismaListingDuplicatesRepository,
    private readonly images: ListingImagesService,
  ) {}

  async candidates(principal: AuthPrincipal, query: DuplicateCandidateQuery): Promise<DuplicateCandidateListResponse> {
    const rows = await this.repository.listCandidates(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  comparison(principal: AuthPrincipal, id: string): Promise<DuplicateCandidateComparisonResponse> {
    return this.repository.comparison(requireAdminPrincipal(principal), id);
  }

  async comparisonImages(principal: AuthPrincipal, id: string) {
    const images = await this.repository.comparisonImages(requireAdminPrincipal(principal), id);
    const [listing, candidateListing] = await Promise.all([
      this.images.toResponse(images.listing),
      this.images.toResponse(images.candidateListing),
    ]);
    return { listing, candidateListing };
  }

  async startReview(principal: AuthPrincipal, id: string, input: DuplicateStartReview) {
    const listing = await this.repository.startReview(requireAdminPrincipal(principal), id, input);
    await this.images.restoreListingImages(listing.id);
    return listing;
  }

  resolveCandidate(principal: AuthPrincipal, id: string, input: DuplicateCandidateDecision) {
    return this.repository.resolveCandidate(requireAdminPrincipal(principal), id, input);
  }

  async sellerDecisions(
    principal: AuthPrincipal,
    query: DuplicatePageQuery,
  ): Promise<DuplicateSellerDecisionListResponse> {
    const rows = await this.repository.listSellerDecisions(principal.userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({ ...row, reviewedAt: row.reviewedAt.toISOString() })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  createAppeal(principal: AuthPrincipal, id: string, input: DuplicateAppealCreate) {
    return this.repository.createAppeal(principal.userId, id, input);
  }

  async appeals(principal: AuthPrincipal, query: DuplicateAppealQuery): Promise<DuplicateAppealListResponse> {
    const rows = await this.repository.listAppeals(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async sellerAppeals(principal: AuthPrincipal, query: DuplicatePageQuery): Promise<DuplicateSellerAppealListResponse> {
    const rows = await this.repository.listSellerAppeals(principal.userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  resolveAppeal(principal: AuthPrincipal, id: string, input: DuplicateAppealDecision) {
    return this.repository.resolveAppeal(requireAdminPrincipal(principal), id, input);
  }
}
