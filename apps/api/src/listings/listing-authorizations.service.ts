import { randomUUID } from "node:crypto";

import { BadRequestException, Injectable } from "@nestjs/common";

import type {
  AdminListingAuthorizationDecisionResponse,
  AdminListingAuthorizationQueueQuery,
  AdminListingAuthorizationQueueResponse,
  AdminListingAuthorizationReject,
  CreateListingAuthorization,
  ListingAuthorizationDocumentListResponse,
  ListingAuthorizationListResponse,
  ListingAuthorizationResponse,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { PrismaListingAuthorizationsRepository } from "@/listings/repositories/prisma-listing-authorizations.repository.js";
import { VerificationDocumentStorageService } from "@/verifications/verification-document-storage.service.js";
import { MAX_DOCUMENT_BYTES, type VerificationUploadFile } from "@/verifications/verification-documents.service.js";

@Injectable()
export class ListingAuthorizationsService {
  constructor(
    private readonly repository: PrismaListingAuthorizationsRepository,
    private readonly storage: VerificationDocumentStorageService,
  ) {}

  async create(
    userId: string,
    listingId: string,
    input: CreateListingAuthorization,
    file: VerificationUploadFile | undefined,
  ): Promise<ListingAuthorizationResponse> {
    this.storage.assertConfigured();
    if (!file) throw new BadRequestException("A document of at most 5 MiB is required");
    const signature = this.validateFile(file);
    const documentId = randomUUID();
    const key = `listing-authority-documents/${randomUUID()}`;
    const row = await this.repository.createWithDocument(
      userId,
      listingId,
      {
        id: documentId,
        key,
        authorityType: input.authorityType,
        documentType: input.documentType,
        mimeType: file.mimetype,
        fileSize: file.size,
        filename: `document.${signature.extension}`,
      },
      () => this.storage.put(key, file.buffer, file.mimetype),
      () => this.storage.remove(key),
    );
    return this.toResponse(row);
  }

  async listMine(userId: string, listingId: string): Promise<ListingAuthorizationListResponse> {
    const rows = await this.repository.listMine(userId, listingId);
    return { items: rows.map((row) => this.toResponse(row)) };
  }

  async listQueue(
    principal: AuthPrincipal,
    query: AdminListingAuthorizationQueueQuery,
  ): Promise<AdminListingAuthorizationQueueResponse> {
    const rows = await this.repository.listQueue(
      requireAdminPrincipal(principal),
      query.page,
      query.pageSize,
      query.status,
    );
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        id: row.id,
        listingId: row.listingId,
        listingSlug: row.listingSlug,
        listingTitle: row.listingTitle,
        authorityType: row.authorityType,
        status: row.status,
        countryCode: row.countryCode,
        stateCode: row.stateCode,
        cityName: row.cityName,
        submittedAt: row.submittedAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async startReview(principal: AuthPrincipal, id: string): Promise<AdminListingAuthorizationDecisionResponse> {
    const row = await this.repository.startReview(requireAdminPrincipal(principal), id);
    return { ...row, reviewedAt: row.reviewedAt?.toISOString() ?? null };
  }

  async approve(principal: AuthPrincipal, id: string): Promise<AdminListingAuthorizationDecisionResponse> {
    this.storage.assertConfigured();
    const admin = requireAdminPrincipal(principal);
    const evidence = await this.repository.getApprovalEvidence(admin, id);
    const fileSize = Number(evidence.fileSize);
    if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
      throw new Error("Stored listing-authority document size is invalid");
    }
    await this.storage.assertAvailable(evidence.storageKey, fileSize);
    const row = await this.repository.approve(admin, id);
    return { ...row, reviewedAt: row.reviewedAt?.toISOString() ?? null };
  }

  async reject(
    principal: AuthPrincipal,
    id: string,
    input: AdminListingAuthorizationReject,
  ): Promise<AdminListingAuthorizationDecisionResponse> {
    const row = await this.repository.reject(requireAdminPrincipal(principal), id, input.reason);
    return { ...row, reviewedAt: row.reviewedAt?.toISOString() ?? null };
  }

  async listDocumentsForReview(
    principal: AuthPrincipal,
    authorizationId: string,
  ): Promise<ListingAuthorizationDocumentListResponse> {
    this.storage.assertConfigured();
    const rows = await this.repository.listDocumentsForReview(requireAdminPrincipal(principal), authorizationId);
    return {
      items: rows.map((row) => {
        const fileSize = Number(row.fileSize);
        if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
          throw new Error("Stored listing-authority document size is invalid");
        }
        return {
          id: row.id,
          documentType: row.documentType,
          mimeType: row.mimeType,
          fileSize,
          uploadedAt: row.uploadedAt.toISOString(),
        };
      }),
    };
  }

  async reviewUrl(principal: AuthPrincipal, authorizationId: string, documentId: string) {
    this.storage.assertConfigured();
    const key = await this.repository.findDocumentForReview(
      requireAdminPrincipal(principal),
      authorizationId,
      documentId,
    );
    const url = await this.storage.createReviewUrl(key);
    return { url, expiresInSeconds: 60 };
  }

  private validateFile(file: VerificationUploadFile | undefined) {
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      file.size !== file.buffer.length ||
      file.size === 0 ||
      file.size > MAX_DOCUMENT_BYTES
    ) {
      throw new BadRequestException("A document of at most 5 MiB is required");
    }
    const signatures = new Map([
      ["application/pdf", { bytes: Buffer.from("%PDF-"), extension: "pdf" }],
      ["image/jpeg", { bytes: Buffer.from([0xff, 0xd8, 0xff]), extension: "jpg" }],
      ["image/png", { bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), extension: "png" }],
    ]);
    const signature = signatures.get(file.mimetype);
    if (!signature || !file.buffer.subarray(0, signature.bytes.length).equals(signature.bytes)) {
      throw new BadRequestException("Only PDF, JPEG and PNG documents are accepted");
    }
    return signature;
  }

  private toResponse(row: {
    id: string;
    listingId: string;
    authorityType: ListingAuthorizationResponse["authorityType"];
    status: ListingAuthorizationResponse["status"];
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): ListingAuthorizationResponse {
    return {
      id: row.id,
      listingId: row.listingId,
      authorityType: row.authorityType,
      status: row.status,
      rejectionReason: row.rejectionReason,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }
}
