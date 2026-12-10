import { Injectable } from "@nestjs/common";
import type { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const INVALID_TOKEN_MESSAGE = "The token is invalid or expired";
const INVALID_REFRESH_MESSAGE = "Refresh session is invalid or expired";

const sessionUserSelect = {
  id: true,
  email: true,
  status: true,
  sessionVersion: true,
  emailVerifiedAt: true,
  roles: { select: { role: true } },
  profile: {
    select: {
      username: true,
      fullName: true,
      preferredLanguage: true,
    },
  },
} as const;

async function lockActiveSessionUser(
  transaction: Prisma.TransactionClient,
  userId: string,
  sessionVersion: number,
): Promise<void> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users"
    WHERE "id" = ${userId}::uuid AND "status" = 'ACTIVE'
      AND "email_verified_at" IS NOT NULL AND "session_version" = ${sessionVersion}
      AND NOT EXISTS (
        SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN'
      )
    FOR UPDATE
  `;
  if (!rows[0]) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
}

@Injectable()
export class PrismaAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByEmail(email: string) {
    return this.prisma.client.user.findUnique({ where: { email } });
  }

  async createPendingUser(email: string, passwordHash: string) {
    return this.prisma.client.user.create({
      data: { email, passwordHash, status: "PENDING" },
      select: { id: true },
    });
  }

  async findVerificationUser(email: string) {
    return this.prisma.client.user.findUnique({
      where: { email },
      select: { id: true, status: true, emailVerifiedAt: true },
    });
  }

  async findRecoveryUser(email: string) {
    return this.prisma.client.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true, emailVerifiedAt: true },
    });
  }

  async findLoginUser(email: string) {
    return this.prisma.client.user.findUnique({
      where: { email },
      select: { ...sessionUserSelect, passwordHash: true },
    });
  }

  async findAccessUser(userId: string) {
    return this.prisma.client.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        status: true,
        sessionVersion: true,
        emailVerifiedAt: true,
        roles: { select: { role: true } },
      },
    });
  }

  async countAdminLoginAttempt(identityHash: string): Promise<number> {
    const rows = await this.prisma.client.$queryRaw<{ attempts: number }[]>`
      INSERT INTO "admin_login_limits" ("identity_hash", "attempts", "window_start")
      VALUES (${identityHash}, 1, CURRENT_TIMESTAMP)
      ON CONFLICT ("identity_hash") DO UPDATE SET
        "attempts" = CASE
          WHEN "admin_login_limits"."window_start" <= CURRENT_TIMESTAMP - INTERVAL '10 minutes' THEN 1
          ELSE "admin_login_limits"."attempts" + 1
        END,
        "window_start" = CASE
          WHEN "admin_login_limits"."window_start" <= CURRENT_TIMESTAMP - INTERVAL '10 minutes'
            THEN CURRENT_TIMESTAMP
          ELSE "admin_login_limits"."window_start"
        END
      RETURNING "attempts"
    `;
    if (!rows[0]) {
      throw new Error("Could not record admin login attempt");
    }
    return rows[0].attempts;
  }

  async findAdminSession(userId: string, sessionId: string, now: Date) {
    return this.prisma.client.refreshToken.findFirst({
      where: {
        id: sessionId,
        userId,
        isAdminSession: true,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      select: { id: true },
    });
  }

  async replaceAdminLoginCode(
    userId: string,
    email: string,
    passwordHash: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await this.lockAdminLoginUser(transaction, userId, email, passwordHash);
      await transaction.adminLoginCode.upsert({
        where: { userId },
        create: { userId, codeHash, expiresAt },
        update: { codeHash, expiresAt },
      });
    });
  }

  async deleteAdminLoginCode(userId: string, codeHash: string): Promise<void> {
    await this.prisma.client.adminLoginCode.deleteMany({ where: { userId, codeHash } });
  }

  private async lockAdminLoginUser(
    transaction: Prisma.TransactionClient,
    userId: string,
    email: string,
    passwordHash: string,
  ): Promise<void> {
    const users = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "users"
      WHERE "id" = ${userId}::uuid AND "email" = ${email} AND "password_hash" = ${passwordHash}
        AND "status" = 'ACTIVE' AND "email_verified_at" IS NOT NULL
      FOR UPDATE
    `;
    if (users.length !== 1) {
      throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
    }
    const admins = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid
        AND EXISTS (SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN')
        AND NOT EXISTS (SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" <> 'ADMIN')
    `;
    if (admins.length !== 1) {
      throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
    }
  }

  async createAdminSession(
    userId: string,
    sessionId: string,
    tokenHash: string,
    email: string,
    passwordHash: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await this.lockAdminLoginUser(transaction, userId, email, passwordHash);
      const consumed = await transaction.adminLoginCode.deleteMany({
        where: { userId, codeHash, expiresAt: { gt: new Date() } },
      });

      if (consumed.count !== 1) {
        throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
      }

      await transaction.refreshToken.create({
        data: { id: sessionId, userId, tokenHash, expiresAt, isAdminSession: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "ADMIN_LOGIN",
          entityType: "admin_session",
          entityId: sessionId,
        },
      });
    });
  }

  async findAuthToken(tokenHash: string) {
    return this.prisma.client.authToken.findUnique({ where: { tokenHash } });
  }

  async findRefreshToken(tokenHash: string) {
    return this.prisma.client.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: sessionUserSelect } },
    });
  }

  async verifyEmail(tokenId: string, userId: string, now: Date): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      const consumed = await transaction.authToken.updateMany({
        where: { id: tokenId, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new ApplicationError("SESSION_INVALID", INVALID_TOKEN_MESSAGE);
      }

      const activated = await transaction.user.updateMany({
        where: { id: userId, status: "PENDING", emailVerifiedAt: null },
        data: { emailVerifiedAt: now, status: "ACTIVE" },
      });

      if (activated.count !== 1) {
        throw new ApplicationError("SESSION_INVALID", INVALID_TOKEN_MESSAGE);
      }

      await transaction.authToken.updateMany({
        where: { userId, purpose: "EMAIL_VERIFICATION", consumedAt: null },
        data: { consumedAt: now },
      });
    });
  }

  async rotateRefreshToken(
    tokenId: string,
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    now: Date,
    sessionVersion: number,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await lockActiveSessionUser(transaction, userId, sessionVersion);
      const revoked = await transaction.refreshToken.updateMany({
        where: { id: tokenId, userId, isAdminSession: false, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });

      if (revoked.count !== 1) {
        throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
      }

      await transaction.refreshToken.create({
        data: { userId, tokenHash, expiresAt },
      });
    });
  }

  async revokeRefreshToken(tokenHash: string, now: Date): Promise<{ count: number }> {
    return this.prisma.client.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  async resetPassword(tokenId: string, userId: string, passwordHash: string, now: Date): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      const consumed = await transaction.authToken.updateMany({
        where: { id: tokenId, consumedAt: null, expiresAt: { gt: now } },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new ApplicationError("SESSION_INVALID", INVALID_TOKEN_MESSAGE);
      }

      await transaction.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
      await transaction.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await transaction.authToken.updateMany({
        where: { userId, purpose: "PASSWORD_RESET", consumedAt: null },
        data: { consumedAt: now },
      });
    });
  }

  async replaceAuthToken(
    userId: string,
    purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET",
    tokenHash: string,
    expiresAt: Date,
    now: Date,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await transaction.authToken.updateMany({
        where: { userId, purpose, consumedAt: null },
        data: { consumedAt: now },
      });
      await transaction.authToken.create({
        data: { userId, purpose, tokenHash, expiresAt },
      });
    });
  }

  async createRefreshToken(userId: string, tokenHash: string, expiresAt: Date, sessionVersion: number) {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockActiveSessionUser(transaction, userId, sessionVersion);
      return transaction.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
    });
  }
}
