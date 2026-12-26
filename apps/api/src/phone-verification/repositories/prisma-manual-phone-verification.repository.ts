import { Injectable } from "@nestjs/common";

import {
  normalizeIndianMobileNumber,
  type PhoneVerificationCancelResponse,
  type PhoneVerificationHistoryItem,
  type PhoneVerificationStatusResponse,
} from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

type UserPhoneRow = {
  id: string;
  status: string;
  emailVerifiedAt: Date | null;
  phone: string | null;
  phoneNumberNormalized: string | null;
  phoneVerificationStatus: "NOT_SUBMITTED" | "PENDING" | "VERIFIED" | "REJECTED";
  phoneVerificationProvider: "MANUAL" | "FIREBASE" | "WHATSAPP" | null;
  phoneVerifiedAt: Date | null;
  phoneVerificationUpdatedAt: Date | null;
};

@Injectable()
export class PrismaManualPhoneVerificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async submit(userId: string, rawPhoneNumber: string): Promise<PhoneVerificationStatusResponse> {
    const normalized = normalizeIndianMobileNumber(rawPhoneNumber);
    if (!normalized) {
      throw new ApplicationError("INVALID_INPUT", "Enter a valid 10-digit Indian mobile number.");
    }

    try {
      return await this.prisma.client.$transaction(async (transaction) => {
        const users = await transaction.$queryRaw<UserPhoneRow[]>`
          SELECT "id", "status", "email_verified_at" AS "emailVerifiedAt",
            "phone", "phone_number_normalized" AS "phoneNumberNormalized",
            "phone_verification_status" AS "phoneVerificationStatus",
            "phone_verification_provider" AS "phoneVerificationProvider",
            "phone_verified_at" AS "phoneVerifiedAt",
            "phone_verification_updated_at" AS "phoneVerificationUpdatedAt"
          FROM "users"
          WHERE "id" = ${userId}::uuid
          FOR UPDATE
        `;
        const user = users[0];
        if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
          throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
        }

        const existingPending = await transaction.phoneVerificationRequest.findFirst({
          where: { userId, status: "PENDING" },
          select: { id: true, phoneNumberNormalized: true },
        });
        if (existingPending) {
          throw new ApplicationError(
            "CONFLICT",
            "You already have a pending phone verification request. Cancel it before submitting a new number.",
          );
        }

        if (user.phoneVerificationStatus === "VERIFIED" && user.phone === normalized) {
          throw new ApplicationError("CONFLICT", "This mobile number is already verified for your account.");
        }

        const claimed = await transaction.user.findFirst({
          where: { phone: normalized, id: { not: userId } },
          select: { id: true },
        });
        if (claimed) {
          throw new ApplicationError("CONFLICT", "This mobile number is already verified by another account.");
        }

        const pendingForPhone = await transaction.phoneVerificationRequest.findFirst({
          where: { phoneNumberNormalized: normalized, status: "PENDING" },
          select: { id: true },
        });
        if (pendingForPhone) {
          throw new ApplicationError("CONFLICT", "This mobile number already has a pending verification request.");
        }

        const clocks = await transaction.$queryRaw<{ now: Date }[]>`
          SELECT statement_timestamp() AS "now"
        `;
        const now = clocks[0]?.now ?? new Date();

        await transaction.user.update({
          where: { id: userId },
          data: {
            phone: null,
            phoneVerifiedAt: null,
            phoneVerifiedById: null,
            phoneNumberNormalized: normalized,
            phoneVerificationStatus: "PENDING",
            phoneVerificationProvider: "MANUAL",
            phoneVerificationUpdatedAt: now,
          },
        });

        const created = await transaction.phoneVerificationRequest.create({
          data: {
            userId,
            phoneNumber: rawPhoneNumber.trim(),
            phoneNumberNormalized: normalized,
            provider: "MANUAL",
            status: "PENDING",
          },
          select: {
            id: true,
            phoneNumber: true,
            phoneNumberNormalized: true,
            provider: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        await transaction.auditLog.create({
          data: {
            actorUserId: userId,
            action: "PHONE_VERIFICATION_SUBMITTED",
            entityType: "PHONE_VERIFICATION_REQUEST",
            entityId: created.id,
            metadata: {
              provider: "MANUAL",
              hadPreviousVerification: user.phoneVerificationStatus === "VERIFIED",
            },
          },
        });

        return {
          phoneNumber: created.phoneNumber,
          phoneNumberNormalized: created.phoneNumberNormalized,
          status: "PENDING",
          provider: created.provider,
          submittedAt: created.createdAt.toISOString(),
          verifiedAt: null,
          updatedAt: now.toISOString(),
          rejectionReason: null,
          activeRequestId: created.id,
          canSubmit: false,
          canCancel: true,
        };
      });
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        throw new ApplicationError(
          "CONFLICT",
          "A pending phone verification request already exists or this mobile number is already verified.",
        );
      }
      throw error;
    }
  }

  async getStatus(userId: string): Promise<PhoneVerificationStatusResponse> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      select: {
        phone: true,
        phoneNumberNormalized: true,
        phoneVerificationStatus: true,
        phoneVerificationProvider: true,
        phoneVerifiedAt: true,
        phoneVerificationUpdatedAt: true,
      },
    });
    if (!user) {
      throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
    }

    const latestRequest = await this.prisma.client.phoneVerificationRequest.findFirst({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        phoneNumber: true,
        phoneNumberNormalized: true,
        provider: true,
        status: true,
        rejectionReason: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const activeRequestId = latestRequest?.status === "PENDING" ? latestRequest.id : null;
    const status = user.phoneVerificationStatus;

    return {
      phoneNumber: latestRequest?.phoneNumber ?? user.phoneNumberNormalized ?? user.phone ?? null,
      phoneNumberNormalized: user.phoneNumberNormalized ?? user.phone ?? latestRequest?.phoneNumberNormalized ?? null,
      status,
      provider: user.phoneVerificationProvider ?? latestRequest?.provider ?? null,
      submittedAt: latestRequest?.createdAt.toISOString() ?? null,
      verifiedAt: user.phoneVerifiedAt?.toISOString() ?? null,
      updatedAt: user.phoneVerificationUpdatedAt?.toISOString() ?? latestRequest?.updatedAt.toISOString() ?? null,
      rejectionReason: status === "REJECTED" ? (latestRequest?.rejectionReason ?? null) : null,
      activeRequestId,
      canSubmit: status !== "PENDING",
      canCancel: status === "PENDING" && activeRequestId !== null,
    };
  }

  async getHistory(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: PhoneVerificationHistoryItem[]; hasMore: boolean }> {
    const rows = await this.prisma.client.phoneVerificationRequest.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: pageSize + 1,
      skip: (page - 1) * pageSize,
      select: {
        id: true,
        phoneNumber: true,
        phoneNumberNormalized: true,
        provider: true,
        status: true,
        rejectionReason: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return {
      items: rows.slice(0, pageSize).map((row) => ({
        id: row.id,
        phoneNumber: row.phoneNumber,
        phoneNumberNormalized: row.phoneNumberNormalized,
        provider: row.provider,
        status: row.status,
        rejectionReason: row.rejectionReason,
        reviewedAt: row.reviewedAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
      hasMore: rows.length > pageSize,
    };
  }

  async cancelPending(userId: string): Promise<PhoneVerificationCancelResponse> {
    return this.prisma.client.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<{ id: string; status: string }[]>`
        SELECT "id", "status" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
      const user = users[0];
      if (!user || user.status !== "ACTIVE") {
        throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
      }

      const pending = await transaction.phoneVerificationRequest.findFirst({
        where: { userId, status: "PENDING" },
        select: { id: true },
      });
      if (!pending) {
        throw new ApplicationError("NOT_FOUND", "No pending phone verification request found");
      }

      const clocks = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
      const now = clocks[0]?.now ?? new Date();

      await transaction.phoneVerificationRequest.update({
        where: { id: pending.id },
        data: { status: "CANCELLED" },
      });

      await transaction.user.update({
        where: { id: userId },
        data: {
          phone: null,
          phoneVerifiedAt: null,
          phoneVerifiedById: null,
          phoneVerificationStatus: "NOT_SUBMITTED",
          phoneVerificationUpdatedAt: now,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "PHONE_VERIFICATION_CANCELLED",
          entityType: "PHONE_VERIFICATION_REQUEST",
          entityId: pending.id,
        },
      });

      return {
        id: pending.id,
        status: "CANCELLED",
        userStatus: "NOT_SUBMITTED",
      };
    });
  }
}
