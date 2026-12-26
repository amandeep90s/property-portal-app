import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { createPrismaClient } from "@repo/db";
import { PrismaAdminUsersRepository } from "@/admin/repositories/prisma-admin-users.repository.js";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

const databaseUrl = process.env.ADMIN_AUTH_INTEGRATION_DATABASE_URL;
const databaseTest = databaseUrl ? test : test.skip;

databaseTest(
  "limits user management and permanently invalidates prior sessions",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const userId = randomUUID();
    const sessionId = randomUUID();
    const userTokenId = randomUUID();
    const grantId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    const secret = "s".repeat(32);
    const rollback = new Error("rollback test fixtures");
    try {
      await client.$transaction(
        async (tx) => {
          await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
          await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
      `;
          await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes'),
          (${userTokenId}::uuid, ${userId}::uuid, ${randomUUID()}, false, statement_timestamp() + INTERVAL '1 day')
      `;
          await tx.$executeRaw`
        INSERT INTO "admin_access_scopes"
          ("id", "user_id", "permission", "scope_type", "country_code", "state_code", "city_name", "granted_by")
        VALUES (${grantId}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'CITY', 'IN', 'PB', 'Pathankot', ${adminId}::uuid)
      `;
          const wrapper = {
            $transaction: (callback) => callback(tx),
            $queryRaw: (...args) => tx.$queryRaw(...args),
            user: tx.user,
            refreshToken: tx.refreshToken,
          };
          const repository = new PrismaAdminUsersRepository({ client: wrapper });
          const authRepository = new PrismaAuthRepository({ client: wrapper });
          const jwt = new JwtService();
          const auth = new AuthService(authRepository, jwt, { get: () => secret }, {});
          const oldToken = await jwt.signAsync(
            { sub: userId, tokenUse: "access", sessionId: userTokenId, sessionVersion: 0 },
            { secret, expiresIn: 900 },
          );
          await expect(auth.verifyAccessToken(oldToken)).resolves.toEqual({
            userId,
            sessionId: userTokenId,
          });
          expect(await repository.list(principal, { page: 1, pageSize: 50 })).toEqual([]);
          await expect(
            repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "scope_type" = 'GLOBAL',
          "country_code" = NULL, "state_code" = NULL, "city_name" = NULL
        WHERE "id" = ${grantId}::uuid
      `;
          expect((await repository.list(principal, { page: 1, pageSize: 50 })).map((row) => row.id)).toContain(userId);
          await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: null } });
          expect(
            (await repository.list(principal, { page: 1, pageSize: 50 })).find((row) => row.id === userId),
          ).toMatchObject({ canChangeStatus: false });
          await expect(
            repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
          expect(
            (await repository.list(principal, { page: 1, pageSize: 50 })).find((row) => row.id === userId),
          ).toMatchObject({ canChangeStatus: true });
          await expect(
            repository.changeStatus(principal, adminId, { status: "SUSPENDED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          await repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" });
          await expect(
            repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect((await tx.user.findUniqueOrThrow({ where: { id: userId } })).sessionVersion).toBe(1);
          expect((await tx.refreshToken.findUniqueOrThrow({ where: { id: userTokenId } })).revokedAt).not.toBeNull();
          await expect(auth.verifyAccessToken(oldToken)).rejects.toBeInstanceOf(UnauthorizedException);
          await repository.changeStatus(principal, userId, { status: "ACTIVE", reason: "resolved" });
          expect((await tx.user.findUniqueOrThrow({ where: { id: userId } })).sessionVersion).toBe(2);
          await expect(auth.verifyAccessToken(oldToken)).rejects.toBeInstanceOf(UnauthorizedException);
          const expiry = new Date(Date.now() + 24 * 60 * 60_000);
          await expect(
            authRepository.createRefreshToken(userId, randomUUID(), randomUUID(), expiry, expiry, 0),
          ).rejects.toMatchObject({ code: "SESSION_INVALID" });
          await expect(
            authRepository.rotateRefreshToken({
              tokenId: userTokenId,
              userId,
              currentHash: randomUUID(),
              nextHash: randomUUID(),
              sessionVersion: 0,
              isAdminSession: false,
              activity: true,
            }),
          ).rejects.toMatchObject({ code: "SESSION_INVALID" });
          const newSessionId = randomUUID();
          await authRepository.createRefreshToken(userId, newSessionId, randomUUID(), expiry, expiry, 2);
          const newToken = await jwt.signAsync(
            { sub: userId, tokenUse: "access", sessionId: newSessionId, sessionVersion: 2 },
            { secret, expiresIn: 900 },
          );
          await expect(auth.verifyAccessToken(newToken)).resolves.toEqual({ userId, sessionId: newSessionId });
          await tx.$executeRaw`
        UPDATE "admin_access_scopes" SET "expires_at" = statement_timestamp() - INTERVAL '1 second'
        WHERE "id" = ${grantId}::uuid
      `;
          await expect(
            repository.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" }),
          ).rejects.toMatchObject({ code: "NOT_FOUND" });
          expect(
            (await tx.auditLog.findMany({ where: { actorUserId: adminId, entityId: userId } }))
              .map((row) => row.action)
              .sort(),
          ).toEqual(["ADMIN_USER_REACTIVATED", "ADMIN_USER_SUSPENDED"]);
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

databaseTest(
  "serializes suspension with concurrent login and refresh creation",
  async () => {
    const client = createPrismaClient(databaseUrl);
    const adminId = randomUUID();
    const userId = randomUUID();
    const sessionId = randomUUID();
    const principal = { userId: adminId, adminSessionId: sessionId };
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    let locked;
    const acquired = new Promise((resolve) => {
      locked = resolve;
    });
    let suspension;
    let login;
    let refresh;
    try {
      await client.$transaction(async (tx) => {
        await tx.$executeRaw`
        INSERT INTO "users" ("id", "status", "email_verified_at", "updated_at")
        VALUES (${adminId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp()),
          (${userId}::uuid, 'ACTIVE', statement_timestamp(), statement_timestamp())
      `;
        await tx.$executeRaw`
        INSERT INTO "user_roles" ("user_id", "role") VALUES (${adminId}::uuid, 'ADMIN')
      `;
        await tx.$executeRaw`
        INSERT INTO "refresh_tokens" ("id", "user_id", "token_hash", "is_admin_session", "expires_at")
        VALUES (${sessionId}::uuid, ${adminId}::uuid, ${randomUUID()}, true, statement_timestamp() + INTERVAL '15 minutes')
      `;
        await tx.$executeRaw`
        INSERT INTO "admin_access_scopes" ("id", "user_id", "permission", "scope_type", "granted_by")
        VALUES (${randomUUID()}::uuid, ${adminId}::uuid, 'USER_SUPPORT', 'GLOBAL', ${adminId}::uuid)
      `;
      });
      const authRepository = new PrismaAuthRepository({ client });
      const expiry = new Date(Date.now() + 60_000);
      const existing = await authRepository.createRefreshToken(userId, randomUUID(), randomUUID(), expiry, expiry, 0);
      const blockedClient = {
        $transaction: (callback) =>
          client.$transaction(
            async (tx) => {
              await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE`;
              locked();
              await gate;
              return callback(tx);
            },
            { timeout: 15_000 },
          ),
      };
      const users = new PrismaAdminUsersRepository({ client: blockedClient });
      suspension = users.changeStatus(principal, userId, { status: "SUSPENDED", reason: "test" });
      await Promise.race([
        acquired,
        suspension.then(() => {
          throw new Error("Suspension completed before acquiring its test lock");
        }),
      ]);
      login = authRepository.createRefreshToken(userId, randomUUID(), randomUUID(), expiry, expiry, 0).then(
        () => null,
        (error) => error,
      );
      refresh = authRepository
        .rotateRefreshToken({
          tokenId: existing.id,
          userId,
          currentHash: existing.tokenHash,
          nextHash: randomUUID(),
          sessionVersion: 0,
          isAdminSession: false,
          activity: true,
        })
        .then(
          () => null,
          (error) => error,
        );
      release();
      await suspension;
      expect(await login).toMatchObject({ code: "SESSION_INVALID" });
      expect(await refresh).toMatchObject({ code: "SESSION_INVALID" });
      expect((await client.refreshToken.findUniqueOrThrow({ where: { id: existing.id } })).revokedAt).not.toBeNull();
      expect(await client.refreshToken.count({ where: { userId, revokedAt: null } })).toBe(0);
    } finally {
      release();
      await Promise.allSettled([suspension, login, refresh].filter(Boolean));
      await client.auditLog.deleteMany({ where: { actorUserId: adminId } });
      await client.adminAccessScope.deleteMany({ where: { userId: adminId } });
      await client.user.deleteMany({ where: { id: { in: [adminId, userId] } } });
      await client.$disconnect();
    }
  },
  40_000,
);
