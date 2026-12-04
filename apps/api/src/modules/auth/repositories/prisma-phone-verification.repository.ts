import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createHmac } from "node:crypto";
import { phoneOtpHash, phoneOtpMatches } from "@/modules/auth/phone-otp.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const OTP_TTL_MS = 10 * 60_000;
const COOLDOWN_MS = 60_000;
const ACCOUNT_WINDOW_MS = 60 * 60_000;
const PHONE_WINDOW_MS = 24 * 60 * 60_000;
const MAX_REQUESTS = 5;
const MAX_ATTEMPTS = 5;
const OPT_IN_VERSION = "whatsapp-phone-verification-v1";

@Injectable()
export class PrismaPhoneVerificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRequest(
    userId: string,
    requestId: string,
    phone: string,
    code: string,
    key: Buffer,
  ): Promise<{ expiresAt: Date }> {
    return this.prisma.client.$transaction(async (transaction) => {
      const users = await transaction.$queryRaw<
        { status: string; emailVerifiedAt: Date | null; phoneVerifiedAt: Date | null }[]
      >`
        SELECT "status", "email_verified_at" AS "emailVerifiedAt",
          "phone_verified_at" AS "phoneVerifiedAt"
        FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
      `;
      const user = users[0];
      if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
        throw new UnauthorizedException("Access session is invalid or expired");
      }
      if (user.phoneVerifiedAt) {
        throw new ConflictException("This account already has a verified phone number");
      }

      const lockKey = createHmac("sha256", key).update(`phone-limit:${phone}`).digest("hex");
      await transaction.$queryRaw`
        SELECT 1 AS "locked" FROM pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))
      `;
      const clocks = await transaction.$queryRaw<{ now: Date }[]>`
        SELECT statement_timestamp() AS "now"
      `;
      const now = clocks[0]?.now;
      if (!now) {
        throw new Error("Could not read database time");
      }
      const [lastAccount, lastPhone, accountCount, phoneCount] = await Promise.all([
        transaction.otpRequest.findFirst({
          where: { userId, purpose: "PHONE_VERIFICATION" },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
        transaction.otpRequest.findFirst({
          where: { phone, purpose: "PHONE_VERIFICATION" },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        }),
        transaction.otpRequest.count({
          where: {
            userId,
            purpose: "PHONE_VERIFICATION",
            createdAt: { gte: new Date(now.getTime() - ACCOUNT_WINDOW_MS) },
          },
        }),
        transaction.otpRequest.count({
          where: {
            phone,
            purpose: "PHONE_VERIFICATION",
            createdAt: { gte: new Date(now.getTime() - PHONE_WINDOW_MS) },
          },
        }),
      ]);
      if (
        (lastAccount && lastAccount.createdAt.getTime() > now.getTime() - COOLDOWN_MS) ||
        (lastPhone && lastPhone.createdAt.getTime() > now.getTime() - COOLDOWN_MS) ||
        accountCount >= MAX_REQUESTS ||
        phoneCount >= MAX_REQUESTS
      ) {
        throw new HttpException(
          "Too many phone verification requests",
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      await transaction.otpRequest.updateMany({
        where: { userId, purpose: "PHONE_VERIFICATION", status: "PENDING" },
        data: { status: "EXPIRED", codeHash: null },
      });
      const expiresAt = new Date(now.getTime() + OTP_TTL_MS);
      await transaction.otpRequest.create({
        data: {
          id: requestId,
          userId,
          phone,
          purpose: "PHONE_VERIFICATION",
          provider: "WHATSAPP",
          status: "PENDING",
          codeHash: phoneOtpHash(key, requestId, userId, phone, code),
          createdAt: now,
          expiresAt,
          whatsappOptInAt: now,
          whatsappOptInVersion: OPT_IN_VERSION,
        },
      });
      return { expiresAt };
    });
  }

  async failRequest(userId: string, requestId: string): Promise<void> {
    await this.prisma.client.otpRequest.updateMany({
      where: { id: requestId, userId, purpose: "PHONE_VERIFICATION", status: "PENDING" },
      data: { status: "FAILED", codeHash: null },
    });
  }

  async verifyRequest(
    userId: string,
    requestId: string,
    code: string,
    key: Buffer,
  ): Promise<"verified" | "invalid"> {
    try {
      return await this.prisma.client.$transaction(
        async (transaction): Promise<"verified" | "invalid"> => {
          const users = await transaction.$queryRaw<
            { status: string; emailVerifiedAt: Date | null; phoneVerifiedAt: Date | null }[]
          >`
          SELECT "status", "email_verified_at" AS "emailVerifiedAt",
            "phone_verified_at" AS "phoneVerifiedAt"
          FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
        `;
          const user = users[0];
          if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
            throw new UnauthorizedException("Access session is invalid or expired");
          }
          if (user.phoneVerifiedAt) {
            throw new ConflictException("This account already has a verified phone number");
          }

          const rows = await transaction.$queryRaw<
            {
              phone: string;
              codeHash: string | null;
              status: string;
              expiresAt: Date;
              attemptCount: number;
            }[]
          >`
          SELECT "phone", "code_hash" AS "codeHash", "status",
            "expires_at" AS "expiresAt", "attempt_count" AS "attemptCount"
          FROM "otp_requests"
          WHERE "id" = ${requestId}::uuid AND "user_id" = ${userId}::uuid
            AND "purpose" = 'PHONE_VERIFICATION' AND "provider" = 'WHATSAPP'
          FOR UPDATE
        `;
          const request = rows[0];
          if (!request || request.status !== "PENDING") {
            return "invalid";
          }
          const clocks = await transaction.$queryRaw<{ now: Date }[]>`
          SELECT statement_timestamp() AS "now"
        `;
          const now = clocks[0]?.now;
          if (!now) {
            throw new Error("Could not read database time");
          }
          if (request.expiresAt <= now || request.attemptCount >= MAX_ATTEMPTS) {
            await transaction.otpRequest.update({
              where: { id: requestId },
              data: {
                status: request.expiresAt <= now ? "EXPIRED" : "LOCKED",
                codeHash: null,
              },
            });
            return "invalid";
          }
          if (!request.codeHash) {
            throw new Error("Pending phone verification has no code hash");
          }
          const candidate = phoneOtpHash(key, requestId, userId, request.phone, code);
          if (!phoneOtpMatches(request.codeHash, candidate)) {
            const attempts = request.attemptCount + 1;
            await transaction.otpRequest.update({
              where: { id: requestId },
              data: {
                attemptCount: attempts,
                ...(attempts >= MAX_ATTEMPTS ? { status: "LOCKED", codeHash: null } : {}),
              },
            });
            return "invalid";
          }
          await transaction.user.update({
            where: { id: userId },
            data: { phone: request.phone, phoneVerifiedAt: now },
          });
          await transaction.otpRequest.update({
            where: { id: requestId },
            data: { status: "VERIFIED", verifiedAt: now, codeHash: null },
          });
          await transaction.otpRequest.updateMany({
            where: { userId, purpose: "PHONE_VERIFICATION", status: "PENDING" },
            data: { status: "EXPIRED", codeHash: null },
          });
          await transaction.auditLog.create({
            data: {
              actorUserId: userId,
              action: "PHONE_VERIFIED",
              entityType: "USER",
              entityId: userId,
              metadata: { provider: "WHATSAPP" },
            },
          });
          return "verified";
        },
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw new ConflictException("This phone number cannot be verified for this account");
      }
      throw error;
    }
  }
}
