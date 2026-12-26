import { Injectable } from "@nestjs/common";

import type {
  VerificationAccountType,
  VerificationListQuery,
  VerificationListResponse,
  VerificationRequirementsResponse,
} from "@repo/contracts";
import { PrismaVerificationsRepository } from "@/verifications/repositories/prisma-verifications.repository.js";

export type VerificationStatusName =
  | "NOT_STARTED"
  | "NOT_SUBMITTED"
  | "PENDING"
  | "IN_REVIEW"
  | "UNDER_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED"
  | "REVERIFICATION_REQUIRED"
  | "SUSPENDED";

const allowedVerificationTransitions: Record<VerificationStatusName, readonly VerificationStatusName[]> = {
  NOT_STARTED: ["PENDING", "NOT_SUBMITTED"],
  NOT_SUBMITTED: ["PENDING"],
  PENDING: ["IN_REVIEW", "UNDER_REVIEW", "REJECTED"],
  IN_REVIEW: ["VERIFIED", "REJECTED", "SUSPENDED"],
  UNDER_REVIEW: ["VERIFIED", "REJECTED", "SUSPENDED"],
  VERIFIED: ["EXPIRED", "REVERIFICATION_REQUIRED", "SUSPENDED"],
  REJECTED: ["NOT_STARTED", "NOT_SUBMITTED", "PENDING"],
  EXPIRED: ["NOT_STARTED", "NOT_SUBMITTED", "PENDING"],
  REVERIFICATION_REQUIRED: ["NOT_STARTED", "NOT_SUBMITTED", "PENDING"],
  SUSPENDED: [],
};

export function assertVerificationStatusTransition(from: VerificationStatusName, to: VerificationStatusName): void {
  if (!allowedVerificationTransitions[from]?.includes(to)) {
    throw new Error(`Invalid verification status transition: ${from} -> ${to}`);
  }
}

const requirementMatrix: VerificationRequirementsResponse["items"] = [
  {
    accountType: "OWNER",
    requirements: [
      {
        dimension: "IDENTITY_VERIFICATION",
        required: true,
        documentTypes: ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"],
      },
      {
        dimension: "OWNERSHIP_VERIFICATION",
        required: true,
        documentTypes: ["PROPERTY_TAX_RECORD", "UTILITY_BILL", "SALE_DEED_EXCERPT", "ALLOTMENT_LETTER"],
      },
      {
        dimension: "LISTING_AUTHORITY_VERIFICATION",
        required: true,
        documentTypes: ["OWNER_AUTHORIZATION"],
      },
    ],
  },
  {
    accountType: "DEALER",
    requirements: [
      {
        dimension: "IDENTITY_VERIFICATION",
        required: true,
        documentTypes: ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"],
      },
      {
        dimension: "BUSINESS_VERIFICATION",
        required: true,
        documentTypes: ["BUSINESS_REGISTRATION", "RERA_CERTIFICATE"],
      },
      {
        dimension: "LISTING_AUTHORITY_VERIFICATION",
        required: true,
        documentTypes: ["OWNER_AUTHORIZATION"],
      },
    ],
  },
  {
    accountType: "BUILDER_DEVELOPER",
    requirements: [
      {
        dimension: "IDENTITY_VERIFICATION",
        required: true,
        documentTypes: ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"],
      },
      {
        dimension: "BUSINESS_VERIFICATION",
        required: true,
        documentTypes: ["BUSINESS_REGISTRATION", "RERA_CERTIFICATE"],
      },
      {
        dimension: "PROFESSIONAL_CREDENTIAL_VERIFICATION",
        required: true,
        documentTypes: ["RERA_CERTIFICATE"],
      },
    ],
  },
  {
    accountType: "SERVICE_PROVIDER",
    requirements: [
      {
        dimension: "IDENTITY_VERIFICATION",
        required: true,
        documentTypes: ["PAN", "VOTER_ID", "DRIVING_LICENCE", "PASSPORT"],
      },
      {
        dimension: "BUSINESS_VERIFICATION",
        required: false,
        documentTypes: ["BUSINESS_REGISTRATION"],
      },
      {
        dimension: "PROFESSIONAL_CREDENTIAL_VERIFICATION",
        required: false,
        documentTypes: ["PROFESSIONAL_CERTIFICATE"],
      },
    ],
  },
];

@Injectable()
export class VerificationsService {
  constructor(private readonly verifications: PrismaVerificationsRepository) {}

  requirements(accountType?: VerificationAccountType): VerificationRequirementsResponse {
    return {
      items: accountType ? requirementMatrix.filter((item) => item.accountType === accountType) : requirementMatrix,
    };
  }

  async listMine(userId: string, { page, pageSize }: VerificationListQuery): Promise<VerificationListResponse> {
    const records = await this.verifications.findForUser(userId, page, pageSize);

    return {
      items: records.slice(0, pageSize).map((record) => ({
        id: record.id,
        verificationType: record.verificationType,
        status: record.status,
        submittedAt: record.submittedAt?.toISOString() ?? null,
        reviewedAt: record.reviewedAt?.toISOString() ?? null,
        expiresAt: record.expiresAt?.toISOString() ?? null,
        rejectionReason: record.rejectionReason,
        businessType: record.businessType,
        registryName: record.registryName,
        registryReference: record.registryReference,
        registryResult: record.registryResult,
        createdAt: record.createdAt.toISOString(),
      })),
      page,
      pageSize,
      hasMore: records.length > pageSize,
    };
  }
}
