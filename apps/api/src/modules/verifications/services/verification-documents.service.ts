import { BadRequestException, Injectable } from "@nestjs/common";
import type {
  VerificationDocumentUpload,
  VerificationDraft,
  VerificationSubmissionResponse,
} from "@repo/contracts";
import { randomUUID } from "node:crypto";
import { requireAdminPrincipal } from "@/modules/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/modules/auth/auth.types.js";
import { PrismaVerificationDocumentsRepository } from "@/modules/verifications/repositories/prisma-verification-documents.repository.js";
import { VerificationDocumentStorageService } from "@/modules/verifications/services/verification-document-storage.service.js";

export interface VerificationUploadFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

@Injectable()
export class VerificationDocumentsService {
  constructor(
    private readonly repository: PrismaVerificationDocumentsRepository,
    private readonly storage: VerificationDocumentStorageService,
  ) {}

  async createDraft(userId: string, input: VerificationDraft) {
    this.storage.assertConfigured();
    return this.repository.createDraft(userId, input.verificationType);
  }

  async upload(
    userId: string,
    verificationId: string,
    input: VerificationDocumentUpload,
    file: VerificationUploadFile | undefined,
  ) {
    this.storage.assertConfigured();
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
      [
        "image/png",
        { bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), extension: "png" },
      ],
    ]);
    const signature = signatures.get(file.mimetype);
    if (!signature || !file.buffer.subarray(0, signature.bytes.length).equals(signature.bytes)) {
      throw new BadRequestException("Only PDF, JPEG and PNG documents are accepted");
    }
    const id = randomUUID();
    const key = `verification-documents/${randomUUID()}`;
    await this.repository.addDocument(
      userId,
      verificationId,
      {
        id,
        key,
        documentType: input.documentType,
        mimeType: file.mimetype,
        fileSize: file.size,
        filename: `document.${signature.extension}`,
      },
      () => this.storage.put(key, file.buffer, file.mimetype),
      () => this.storage.remove(key),
    );
    return { id };
  }

  async submit(userId: string, verificationId: string): Promise<VerificationSubmissionResponse> {
    this.storage.assertConfigured();
    const result = await this.repository.submit(userId, verificationId, (key, fileSize) =>
      this.storage.assertAvailable(key, fileSize),
    );
    return { id: result.id, status: "PENDING", submittedAt: result.submittedAt.toISOString() };
  }

  async listForReview(principal: AuthPrincipal, verificationId: string) {
    this.storage.assertConfigured();
    const documents = await this.repository.listForReview(
      requireAdminPrincipal(principal),
      verificationId,
    );
    return {
      items: documents.map((document) => {
        const fileSize = Number(document.fileSize);
        if (!Number.isSafeInteger(fileSize) || fileSize <= 0) {
          throw new Error("Stored verification document size is invalid");
        }
        return {
          id: document.id,
          documentType: document.documentType,
          mimeType: document.mimeType,
          fileSize,
          uploadedAt: document.uploadedAt.toISOString(),
        };
      }),
    };
  }

  async reviewUrl(principal: AuthPrincipal, verificationId: string, documentId: string) {
    this.storage.assertConfigured();
    const key = await this.repository.authorizeReview(
      requireAdminPrincipal(principal),
      verificationId,
      documentId,
    );
    const url = await this.storage.createReviewUrl(key);
    return { url, expiresInSeconds: 60 };
  }
}
