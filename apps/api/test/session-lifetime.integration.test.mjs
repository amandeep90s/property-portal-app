import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { UnauthorizedException } from "@nestjs/common";

import { createPrismaClient } from "@repo/db";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest.each([true, false])(
  "rotates and expires sessions using database time (admin=%s)",
  async (isAdminSession) => {
    const client = createPrismaClient(databaseUrl);
    const userId = randomUUID();
    const sessionId = randomUUID();
    const rollback = new Error("rollback fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          if (isAdminSession) {
            await tx.$executeRaw`INSERT INTO "user_roles" ("user_id", "role") VALUES (${userId}::uuid, 'ADMIN')`;
          }
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at", "absolute_expires_at")
        VALUES (${sessionId}::uuid, ${userId}::uuid, 'first', ${isAdminSession},
          statement_timestamp() + INTERVAL '1 hour', statement_timestamp() + INTERVAL '30 days')
      `;
          const repository = new PrismaAuthRepository({
            client: {
              $transaction: (callback) => callback(tx),
              $queryRaw: (...args) => tx.$queryRaw(...args),
              refreshToken: tx.refreshToken,
            },
          });
          const rotate = (currentHash, nextHash, activity) =>
            repository.rotateRefreshToken({
              tokenId: sessionId,
              userId,
              currentHash,
              nextHash,
              sessionVersion: 0,
              isAdminSession,
              activity,
            });
          const authService = new AuthService(
            repository,
            { verifyAsync: async () => ({ sub: userId, tokenUse: "access", sessionId, sessionVersion: 0 }) },
            { get: () => "s".repeat(32) },
            {},
          );
          const initial = await tx.refreshToken.findUniqueOrThrow({ where: { id: sessionId } });
          await rotate("first", "second", false);
          const withoutActivity = await tx.refreshToken.findUniqueOrThrow({ where: { id: sessionId } });
          expect(withoutActivity.expiresAt.getTime()).toBe(initial.expiresAt.getTime());
          await expect(rotate("first", "replay", true)).rejects.toMatchObject({ code: "SESSION_INVALID" });
          const beforeRenewal = await repository.databaseTime();
          await rotate("second", "third", true);
          const renewed = await tx.refreshToken.findUniqueOrThrow({ where: { id: sessionId } });
          if (isAdminSession) {
            expect(renewed.expiresAt.getTime() - beforeRenewal.getTime()).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000);
            expect(renewed.expiresAt.getTime() - beforeRenewal.getTime()).toBeLessThan(24 * 60 * 60 * 1000 + 5000);
          } else {
            expect(renewed.expiresAt.getTime()).toBe(initial.absoluteExpiresAt.getTime());
          }
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "expires_at" = statement_timestamp() + INTERVAL '1 hour',
          "absolute_expires_at" = statement_timestamp() + INTERVAL '2 hours'
        WHERE "id" = ${sessionId}::uuid
      `;
          const capped = await tx.refreshToken.findUniqueOrThrow({ where: { id: sessionId } });
          await rotate("third", "fourth", true);
          expect((await tx.refreshToken.findUniqueOrThrow({ where: { id: sessionId } })).expiresAt.getTime()).toBe(
            capped.absoluteExpiresAt.getTime(),
          );
          await expect(authService.verifyAccessToken("access")).resolves.toEqual(
            isAdminSession ? { userId, adminSessionId: sessionId } : { userId, sessionId },
          );
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${sessionId}::uuid
      `;
          await expect(rotate("fourth", "fifth", true)).rejects.toMatchObject({ code: "SESSION_INVALID" });
          await expect(authService.verifyAccessToken("access")).rejects.toBeInstanceOf(UnauthorizedException);
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "expires_at" = statement_timestamp() + INTERVAL '1 hour',
          "absolute_expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${sessionId}::uuid
      `;
          await expect(rotate("fourth", "fifth", true)).rejects.toMatchObject({ code: "SESSION_INVALID" });
          await expect(authService.verifyAccessToken("access")).rejects.toBeInstanceOf(UnauthorizedException);
          await tx.$executeRaw`
        UPDATE "refresh_tokens" SET "expires_at" = statement_timestamp() + INTERVAL '1 hour',
          "absolute_expires_at" = statement_timestamp() + INTERVAL '2 hours'
        WHERE "id" = ${sessionId}::uuid
      `;
          await repository.revokeRefreshToken("fourth", new Date());
          await expect(authService.verifyAccessToken("access")).rejects.toBeInstanceOf(UnauthorizedException);
          await expect(rotate("fourth", "fifth", true)).rejects.toMatchObject({ code: "SESSION_INVALID" });
          throw rollback;
        },
        { timeout: 30_000 },
      );
      throw new Error("Test transaction unexpectedly committed");
    } catch (error) {
      if (error !== rollback) throw error;
    } finally {
      await client.$disconnect();
    }
  },
  40_000,
);
