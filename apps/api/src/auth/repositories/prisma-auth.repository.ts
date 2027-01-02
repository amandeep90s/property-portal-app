import { Injectable } from "@nestjs/common";

import type { Prisma } from "@repo/db";
import { ADMIN_SESSION_TTL_MS, REFRESH_TOKEN_TTL_MS } from "@/auth/auth.constants.js";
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

async function lockActiveAdminSessionUser(
  transaction: Prisma.TransactionClient,
  userId: string,
  sessionVersion: number,
): Promise<void> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users"
    WHERE "id" = ${userId}::uuid AND "status" = 'ACTIVE'
      AND "email_verified_at" IS NOT NULL AND "session_version" = ${sessionVersion}
    FOR UPDATE
  `;
  if (!rows[0]) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
  const admins = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid
      AND EXISTS (SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN')
      AND NOT EXISTS (SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" <> 'ADMIN')
  `;
  if (!admins[0]) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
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

  async findPasswordUser(userId: string) {
    return this.prisma.client.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true, sessionVersion: true },
    });
  }

  async findAccessContext(userId: string, sessionId: string) {
    const rows = await this.prisma.client.$queryRaw<
      {
        id: string;
        status: string;
        sessionVersion: number;
        emailVerifiedAt: Date | null;
        hasAdminRole: boolean;
        hasOtherRole: boolean;
        hasActiveSession: boolean;
      }[]
    >`
      WITH access_user AS (
        SELECT
          user_account."id",
          user_account."status"::text AS "status",
          user_account."session_version" AS "sessionVersion",
          user_account."email_verified_at" AS "emailVerifiedAt",
          EXISTS (
            SELECT 1 FROM "user_roles" AS role
            WHERE role."user_id" = user_account."id" AND role."role" = 'ADMIN'
          ) AS "hasAdminRole",
          EXISTS (
            SELECT 1 FROM "user_roles" AS role
            WHERE role."user_id" = user_account."id" AND role."role" <> 'ADMIN'
          ) AS "hasOtherRole"
        FROM "users" AS user_account
        WHERE user_account."id" = ${userId}::uuid
      )
      SELECT
        access_user.*,
        EXISTS (
          SELECT 1 FROM "refresh_tokens" AS session
          WHERE session."id" = ${sessionId}::uuid
            AND session."user_id" = access_user."id"
            AND session."is_admin_session" = (
              access_user."hasAdminRole" AND NOT access_user."hasOtherRole"
            )
            AND session."revoked_at" IS NULL
            AND session."expires_at" > statement_timestamp()
            AND session."absolute_expires_at" > statement_timestamp()
        ) AS "hasActiveSession"
      FROM access_user
    `;
    return rows[0];
  }

  async findSessionUser(userId: string) {
    return this.prisma.client.user.findUnique({
      where: { id: userId },
      select: sessionUserSelect,
    });
  }

  async countLoginCodeAttempt(identityHash: string): Promise<number> {
    const rows = await this.prisma.client.$queryRaw<{ attempts: number }[]>`
      INSERT INTO "login_code_limits" ("identity_hash", "attempts", "window_start")
      VALUES (${identityHash}, 1, CURRENT_TIMESTAMP)
      ON CONFLICT ("identity_hash") DO UPDATE SET
        "attempts" = CASE
          WHEN "login_code_limits"."window_start" <= CURRENT_TIMESTAMP - INTERVAL '10 minutes' THEN 1
          ELSE "login_code_limits"."attempts" + 1
        END,
        "window_start" = CASE
          WHEN "login_code_limits"."window_start" <= CURRENT_TIMESTAMP - INTERVAL '10 minutes'
            THEN CURRENT_TIMESTAMP
          ELSE "login_code_limits"."window_start"
        END
      RETURNING "attempts"
    `;
    if (!rows[0]) {
      throw new Error("Could not record sign-in attempt");
    }
    return rows[0].attempts;
  }

  async databaseTime(): Promise<Date> {
    const rows = await this.prisma.client.$queryRaw<{ now: Date }[]>`SELECT statement_timestamp() AS "now"`;
    if (!rows[0]) throw new Error("Could not read database time");
    return rows[0].now;
  }

  async replaceAdminLoginCode(
    userId: string,
    email: string,
    passwordHash: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<void> {
    return this.replaceLoginCode(userId, email, passwordHash, codeHash, expiresAt, true);
  }

  async replaceLoginCode(
    userId: string,
    email: string,
    passwordHash: string,
    codeHash: string,
    expiresAt: Date,
    isAdmin: boolean,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      if (isAdmin) {
        await this.lockAdminLoginUser(transaction, userId, email, passwordHash);
      } else {
        await this.lockRegularLoginUser(transaction, userId, email, passwordHash);
      }
      await transaction.$executeRaw`
        INSERT INTO "email_login_codes" ("user_id", "code_hash", "expires_at")
        VALUES (${userId}::uuid, ${codeHash}, ${expiresAt})
        ON CONFLICT ("user_id") DO UPDATE SET
          "code_hash" = EXCLUDED."code_hash", "expires_at" = EXCLUDED."expires_at"
      `;
    });
  }

  async deleteAdminLoginCode(userId: string, codeHash: string): Promise<void> {
    await this.deleteLoginCode(userId, codeHash);
  }

  async deleteLoginCode(userId: string, codeHash: string): Promise<void> {
    await this.prisma.client.$executeRaw`
      DELETE FROM "email_login_codes" WHERE "user_id" = ${userId}::uuid AND "code_hash" = ${codeHash}
    `;
  }

  private async lockRegularLoginUser(
    transaction: Prisma.TransactionClient,
    userId: string,
    email: string,
    passwordHash: string,
  ): Promise<void> {
    const users = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "users"
      WHERE "id" = ${userId}::uuid AND "email" = ${email} AND "password_hash" = ${passwordHash}
        AND "status" = 'ACTIVE' AND "email_verified_at" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM "user_roles" WHERE "user_id" = ${userId}::uuid AND "role" = 'ADMIN'
        )
      FOR UPDATE
    `;
    if (users.length !== 1) {
      throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
    }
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
    absoluteExpiresAt: Date,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await this.lockAdminLoginUser(transaction, userId, email, passwordHash);
      const consumed = await transaction.$queryRaw<{ userId: string }[]>`
        DELETE FROM "email_login_codes"
        WHERE "user_id" = ${userId}::uuid AND "code_hash" = ${codeHash}
          AND "expires_at" > statement_timestamp()
        RETURNING "user_id" AS "userId"
      `;

      if (consumed.length !== 1) {
        throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
      }

      await transaction.refreshToken.create({
        data: {
          id: sessionId,
          userId,
          tokenHash,
          expiresAt,
          absoluteExpiresAt,
          isAdminSession: true,
        },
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

  async createRegularSession(
    userId: string,
    sessionId: string,
    tokenHash: string,
    email: string,
    passwordHash: string,
    codeHash: string,
    expiresAt: Date,
    absoluteExpiresAt: Date,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await this.lockRegularLoginUser(transaction, userId, email, passwordHash);
      const consumed = await transaction.$queryRaw<{ userId: string }[]>`
        DELETE FROM "email_login_codes"
        WHERE "user_id" = ${userId}::uuid AND "code_hash" = ${codeHash}
          AND "expires_at" > statement_timestamp()
        RETURNING "user_id" AS "userId"
      `;
      if (consumed.length !== 1) {
        throw new ApplicationError("SESSION_INVALID", "Email, password or sign-in code is incorrect");
      }

      await transaction.refreshToken.create({
        data: {
          id: sessionId,
          userId,
          tokenHash,
          expiresAt,
          absoluteExpiresAt,
          isAdminSession: false,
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

  async rotateRefreshToken(input: {
    tokenId: string;
    userId: string;
    currentHash: string;
    nextHash: string;
    sessionVersion: number;
    isAdminSession: boolean;
    activity: boolean;
  }): Promise<number> {
    return this.prisma.client.$transaction(async (transaction) => {
      if (input.isAdminSession) {
        await lockActiveAdminSessionUser(transaction, input.userId, input.sessionVersion);
      } else {
        await lockActiveSessionUser(transaction, input.userId, input.sessionVersion);
      }
      const rows = await transaction.$queryRaw<{ now: Date }[]>`SELECT statement_timestamp() AS "now"`;
      if (!rows[0]) throw new Error("Could not read database time");
      const now = rows[0].now;
      const session = await transaction.refreshToken.findFirst({
        where: {
          id: input.tokenId,
          userId: input.userId,
          tokenHash: input.currentHash,
          isAdminSession: input.isAdminSession,
          revokedAt: null,
          expiresAt: { gt: now },
          absoluteExpiresAt: { gt: now },
        },
        select: { expiresAt: true, absoluteExpiresAt: true },
      });
      if (!session) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
      const idleTtl = input.isAdminSession ? ADMIN_SESSION_TTL_MS : REFRESH_TOKEN_TTL_MS;
      const expiresAt = input.activity
        ? new Date(Math.min(now.getTime() + idleTtl, session.absoluteExpiresAt.getTime()))
        : session.expiresAt;
      const updated = await transaction.refreshToken.updateMany({
        where: { id: input.tokenId, tokenHash: input.currentHash, revokedAt: null },
        data: { tokenHash: input.nextHash, expiresAt },
      });
      if (updated.count !== 1) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
      return expiresAt.getTime() - now.getTime();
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

  async changePassword(
    userId: string,
    sessionId: string,
    sessionVersion: number,
    previousHash: string,
    passwordHash: string,
    isAdminSession: boolean,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      if (isAdminSession) {
        await lockActiveAdminSessionUser(transaction, userId, sessionVersion);
      } else {
        await lockActiveSessionUser(transaction, userId, sessionVersion);
      }
      const session = await transaction.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "refresh_tokens"
        WHERE "id" = ${sessionId}::uuid AND "user_id" = ${userId}::uuid
          AND "is_admin_session" = ${isAdminSession} AND "revoked_at" IS NULL
          AND "expires_at" > statement_timestamp() AND "absolute_expires_at" > statement_timestamp()
        FOR UPDATE
      `;
      if (!session[0]) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
      const updated = await transaction.user.updateMany({
        where: { id: userId, passwordHash: previousHash, sessionVersion },
        data: { passwordHash, sessionVersion: { increment: 1 } },
      });
      if (updated.count !== 1) throw new ApplicationError("SESSION_INVALID", INVALID_REFRESH_MESSAGE);
      const now = new Date();
      await transaction.refreshToken.updateMany({
        where: { userId, id: { not: sessionId }, revokedAt: null },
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

  async createRefreshToken(
    userId: string,
    sessionId: string,
    tokenHash: string,
    expiresAt: Date,
    absoluteExpiresAt: Date,
    sessionVersion: number,
  ) {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockActiveSessionUser(transaction, userId, sessionVersion);
      return transaction.refreshToken.create({
        data: { id: sessionId, userId, tokenHash, expiresAt, absoluteExpiresAt },
      });
    });
  }
}
