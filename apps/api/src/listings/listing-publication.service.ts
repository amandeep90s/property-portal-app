import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type {
  AdminListingDecisionResponse,
  AdminListingQueueQuery,
  AdminListingQueueResponse,
  AdminListingReviewResponse,
  ListingAuthorityAttestation,
  ListingLifecycleResponse,
  PublicListingListResponse,
  PublicListingQuery,
  PublicListingResponse,
  PublicListingSummary,
  PublicSellerListingListResponse,
  PublicSellerListingQuery,
  SellerListingListQuery,
  SellerListingListResponse,
  SubmitListingResponse,
} from "@repo/contracts";
import { listingAuthorityAttestationNoticeVersion } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";
import { PrismaListingPublicationRepository } from "@/listings/repositories/prisma-listing-publication.repository.js";

export function resolveListingLifetimeDays(raw: string | undefined): number {
  if (raw !== undefined && !/^\d+$/.test(raw)) {
    throw new Error("LISTING_LIFETIME_DAYS must be an integer from 60 through 90");
  }
  const days = Number(raw ?? "90");
  if (!Number.isInteger(days) || days < 60 || days > 90) {
    throw new Error("LISTING_LIFETIME_DAYS must be an integer from 60 through 90");
  }
  return days;
}

export function toPublicListingSummary(
  row: Awaited<ReturnType<PrismaListingPublicationRepository["listPublic"]>>[number],
  coverImageUrl: string | null = null,
): PublicListingSummary {
  if (!row.publishedAt) throw new Error("Published listing is missing its publication timestamp");
  return {
    id: row.id,
    slug: row.slug,
    coverImageUrl,
    title: row.title,
    purpose: row.purpose,
    propertyType: row.propertyType.name,
    countryCode: row.countryCode,
    countryName: row.countryName,
    stateCode: row.stateCode,
    stateName: row.stateName,
    cityName: row.cityName,
    locality: row.locality?.name ?? null,
    price: row.price?.toString() ?? null,
    priceType: row.priceType,
    negotiable: row.negotiable,
    areaValue: row.areaValue?.toString() ?? null,
    areaUnit: row.areaUnit,
    areaBasis: row.areaBasis,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    publishedAt: row.publishedAt.toISOString(),
  };
}

@Injectable()
export class ListingPublicationService {
  constructor(
    private readonly repository: PrismaListingPublicationRepository,
    private readonly config: ConfigService,
    private readonly images: ListingImagesService,
  ) {}

  async submit(userId: string, id: string, attestation: ListingAuthorityAttestation): Promise<SubmitListingResponse> {
    if (!attestation.authorityAttested) {
      throw new Error("A seller authority declaration is required to submit a listing");
    }
    const row = await this.repository.submit(userId, id, listingAuthorityAttestationNoticeVersion);
    return {
      id: row.id,
      status: "PENDING_REVIEW",
      submittedAt: row.updatedAt.toISOString(),
    };
  }

  async listSellerListings(userId: string, query: SellerListingListQuery): Promise<SellerListingListResponse> {
    const { rows, total } = await this.repository.listSellerListings(userId, query);
    const covers = await this.images.sellerCovers(
      userId,
      rows.map((row) => row.id),
    );
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        purpose: row.purpose,
        status: row.status,
        cityName: row.cityName,
        locality: row.locality,
        price: row.price?.toString() ?? null,
        priceType: row.priceType,
        publishedAt: row.publishedAt?.toISOString() ?? null,
        expiresAt: row.expiresAt?.toISOString() ?? null,
        lastConfirmedAvailableAt: row.lastConfirmedAvailableAt?.toISOString() ?? null,
        updatedAt: row.updatedAt.toISOString(),
        moderationReason: row.moderationReason,
        duplicateCandidateId: row.duplicateCandidateId,
        duplicateAppealStatus: row.duplicateAppealStatus,
        coverImage: covers.get(row.id) ?? null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: query.page * query.pageSize < total,
      total,
    };
  }

  async listPublicForSeller(
    username: string,
    query: PublicSellerListingQuery,
  ): Promise<PublicSellerListingListResponse> {
    const { rows, totalCount } = await this.repository.listPublicForSeller(username.toLowerCase(), query);
    return {
      items: rows
        .slice(0, query.pageSize)
        .map((row) => toPublicListingSummary(row, this.images.publicCoverUrl(row.images[0]?.storageKey ?? null))),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
      totalCount,
    };
  }

  async listQueue(principal: AuthPrincipal, query: AdminListingQueueQuery): Promise<AdminListingQueueResponse> {
    const rows = await this.repository.listQueue(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        purpose: row.purpose,
        status: row.status,
        propertyType: row.propertyType,
        countryCode: row.countryCode,
        stateCode: row.stateCode,
        cityName: row.cityName,
        locality: row.locality,
        submittedAt: row.submittedAt?.toISOString() ?? null,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async startReview(principal: AuthPrincipal, id: string): Promise<AdminListingDecisionResponse> {
    const row = await this.repository.startReview(requireAdminPrincipal(principal), id);
    return { ...row, reviewedAt: row.reviewedAt.toISOString() };
  }

  async findForReview(principal: AuthPrincipal, id: string): Promise<AdminListingReviewResponse> {
    const row = await this.repository.findForReview(requireAdminPrincipal(principal), id);
    return {
      ...row,
      price: row.price?.toString() ?? null,
      authorityAttestedAt: row.authorityAttestedAt?.toISOString() ?? null,
      submittedAt: row.submittedAt?.toISOString() ?? null,
    };
  }

  async approve(principal: AuthPrincipal, id: string): Promise<AdminListingDecisionResponse> {
    const admin = requireAdminPrincipal(principal);
    const row = await this.repository.approve(admin, id, this.listingLifetimeDays(), (listingId) =>
      this.images.promoteListingImages(listingId),
    );
    await this.images.removePrivateListingImages(row.id);
    return { ...row, reviewedAt: row.reviewedAt.toISOString() };
  }

  async reject(principal: AuthPrincipal, id: string, reason: string): Promise<AdminListingDecisionResponse> {
    const row = await this.repository.reject(requireAdminPrincipal(principal), id, reason);
    return { ...row, reviewedAt: row.reviewedAt.toISOString() };
  }

  async renew(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.renew(userId, id);
    await this.images.resetForReupload(userId, row.id);
    return this.toLifecycleResponse(row);
  }

  async markSold(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.markSold(userId, id);
    await this.images.withdrawListingImages(row.id);
    return this.toLifecycleResponse(row);
  }

  async markRented(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.markRented(userId, id);
    await this.images.withdrawListingImages(row.id);
    return this.toLifecycleResponse(row);
  }

  async markLeased(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.markLeased(userId, id);
    await this.images.withdrawListingImages(row.id);
    return this.toLifecycleResponse(row);
  }

  async pause(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.pause(userId, id);
    await this.images.restoreListingImages(row.id);
    return this.toLifecycleResponse(row);
  }

  async confirmAvailability(userId: string, id: string): Promise<ListingLifecycleResponse> {
    const row = await this.repository.confirmAvailability(userId, id, (listingId) =>
      this.images.promoteListingImages(listingId),
    );
    await this.images.removePrivateListingImages(row.id);
    return this.toLifecycleResponse(row);
  }

  async listPublic(query: PublicListingQuery): Promise<PublicListingListResponse> {
    const rows = await this.repository.listPublic(query);
    return {
      items: rows
        .slice(0, query.pageSize)
        .map((row) => toPublicListingSummary(row, this.images.publicCoverUrl(row.images[0]?.storageKey ?? null))),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async findPublic(slug: string): Promise<PublicListingResponse> {
    const row = await this.repository.findPublic(slug);
    return {
      ...toPublicListingSummary(row, this.images.publicCoverUrl(row.images[0]?.storageKey ?? null)),
      description: row.description,
      furnishing: row.furnishing,
      details: row.details
        ? {
            availabilityDate: row.details.availabilityDate?.toISOString().slice(0, 10) ?? null,
            depositAmountInr: row.details.depositAmountInr?.toString() ?? null,
            maintenanceAmountInr: row.details.maintenanceAmountInr?.toString() ?? null,
            maintenanceIncluded: row.details.maintenanceIncluded,
            brokerageAmountInr: row.details.brokerageAmountInr?.toString() ?? null,
            brokerageDisclosure: row.details.brokerageDisclosure,
            pgPriceBasis: row.details.pgPriceBasis,
            pgSharingCapacity: row.details.pgSharingCapacity,
            pgMeals: row.details.pgMeals,
          }
        : null,
      seller: row.seller.profile
        ? { username: row.seller.profile.username, fullName: row.seller.profile.fullName }
        : null,
    };
  }

  private toLifecycleResponse(
    row: Awaited<ReturnType<PrismaListingPublicationRepository["renew"]>>,
  ): ListingLifecycleResponse {
    return {
      id: row.id,
      status: row.status,
      expiresAt: row.expiresAt?.toISOString() ?? null,
      lastConfirmedAvailableAt: row.lastConfirmedAvailableAt?.toISOString() ?? null,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private listingLifetimeDays(): number {
    return resolveListingLifetimeDays(this.config.get<string>("LISTING_LIFETIME_DAYS"));
  }
}
