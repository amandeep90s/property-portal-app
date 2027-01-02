import "reflect-metadata";

import { createHash } from "node:crypto";

import { jest } from "@jest/globals";
import { HttpException, UnauthorizedException } from "@nestjs/common";
import * as argon2 from "argon2";

import { adminLoginSchema, loginWithCodeSchema } from "@repo/contracts";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const sessionId = "018f0000-0000-7000-8000-000000000101";

describe("email code sign-in", () => {
  let user;
  let repository;
  let email;
  let jwt;
  let service;

  beforeEach(async () => {
    user = {
      id: userId,
      email: "admin@example.com",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionVersion: 0,
      passwordHash: await argon2.hash("correct-password"),
      roles: [{ role: "ADMIN" }],
      profile: null,
    };
    repository = {
      countLoginCodeAttempt: jest.fn().mockResolvedValue(1),
      findLoginUser: jest.fn().mockResolvedValue(user),
      replaceAdminLoginCode: jest.fn().mockResolvedValue(undefined),
      deleteAdminLoginCode: jest.fn().mockResolvedValue(undefined),
      replaceLoginCode: jest.fn().mockResolvedValue(undefined),
      deleteLoginCode: jest.fn().mockResolvedValue(undefined),
      createRegularSession: jest.fn().mockResolvedValue(undefined),
      createAdminSession: jest.fn().mockResolvedValue(undefined),
      findAccessContext: jest.fn().mockResolvedValue({
        id: userId,
        status: user.status,
        sessionVersion: user.sessionVersion,
        emailVerifiedAt: user.emailVerifiedAt,
        hasAdminRole: true,
        hasOtherRole: false,
        hasActiveSession: true,
      }),
      findSessionUser: jest.fn().mockResolvedValue(user),
      databaseTime: jest.fn().mockResolvedValue(new Date("2026-01-01T00:00:00Z")),
      findRefreshToken: jest.fn(),
      rotateRefreshToken: jest.fn().mockResolvedValue(60_000),
      revokeRefreshToken: jest.fn().mockResolvedValue({ count: 1 }),
    };
    email = {
      assertConfigured: jest.fn(),
      sendAdminLoginCode: jest.fn().mockResolvedValue(undefined),
      sendLoginCode: jest.fn().mockResolvedValue(undefined),
    };
    jwt = { signAsync: jest.fn().mockResolvedValue("access"), verifyAsync: jest.fn() };
    service = new AuthService(repository, jwt, { get: jest.fn().mockReturnValue("s".repeat(32)) }, email);
  });

  test("requires a password before sending a code and stores only a keyed hash", async () => {
    await expect(service.requestAdminLoginCode(user.email, "wrong")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(email.sendAdminLoginCode).not.toHaveBeenCalled();
    await service.requestAdminLoginCode(user.email, "correct-password");
    const code = email.sendAdminLoginCode.mock.calls[0][1];
    expect(code).toMatch(/^\d{6}$/);
    const storedHash = repository.replaceAdminLoginCode.mock.calls[0][3];
    expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(storedHash).not.toContain(code);
    await service.adminLogin(user.email, "correct-password", code);
    expect(repository.createAdminSession.mock.calls[0][5]).toBe(storedHash);
    expect(repository.createAdminSession.mock.calls[0][2]).toMatch(/^[a-f0-9]{64}$/);
    expect(jwt.signAsync.mock.calls[0][0]).toMatchObject({ sub: userId, sessionId: expect.any(String) });
    expect(repository.createAdminSession.mock.calls[0][6].toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  test("deletes the challenge when email delivery fails", async () => {
    email.sendAdminLoginCode.mockRejectedValue(new Error("delivery failed"));
    await expect(service.requestAdminLoginCode(user.email, "correct-password")).rejects.toThrow("delivery failed");
    expect(repository.deleteAdminLoginCode).toHaveBeenCalledWith(
      userId,
      repository.replaceAdminLoginCode.mock.calls[0][3],
    );
  });

  test("limits both code requests and verification attempts per account", async () => {
    repository.countLoginCodeAttempt.mockResolvedValue(6);
    await expect(service.requestAdminLoginCode(user.email, "correct-password")).rejects.toBeInstanceOf(HttpException);
    await expect(service.adminLogin(user.email, "correct-password", "123456")).rejects.toBeInstanceOf(HttpException);
    expect(repository.findLoginUser).not.toHaveBeenCalled();
  });

  test("rejects password-only and revoked admin sessions, and rejects admin tokens on customer refresh", async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: userId, tokenUse: "access" });
    await expect(service.verifyAccessToken("old")).rejects.toBeInstanceOf(UnauthorizedException);
    jwt.verifyAsync.mockResolvedValue({
      sub: userId,
      tokenUse: "access",
      sessionId,
      sessionVersion: 0,
    });
    await expect(service.verifyAccessToken("admin")).resolves.toEqual({ userId, adminSessionId: sessionId });
    repository.findAccessContext.mockResolvedValue({
      id: userId,
      status: user.status,
      sessionVersion: user.sessionVersion,
      emailVerifiedAt: user.emailVerifiedAt,
      hasAdminRole: true,
      hasOtherRole: false,
      hasActiveSession: false,
    });
    await expect(service.verifyAccessToken("revoked")).rejects.toBeInstanceOf(UnauthorizedException);
    repository.findAccessContext.mockResolvedValue({
      id: userId,
      status: user.status,
      sessionVersion: user.sessionVersion,
      emailVerifiedAt: user.emailVerifiedAt,
      hasAdminRole: true,
      hasOtherRole: true,
      hasActiveSession: true,
    });
    await expect(service.verifyAccessToken("mixed-role")).rejects.toBeInstanceOf(UnauthorizedException);
    repository.findRefreshToken.mockResolvedValue({
      isAdminSession: true,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      user,
    });
    await expect(service.refresh("admin")).rejects.toBeInstanceOf(UnauthorizedException);
    await service.logout("admin");
    expect(repository.revokeRefreshToken).toHaveBeenCalledWith(
      createHash("sha256").update("admin").digest("hex"),
      expect.any(Date),
    );
  });

  test("refreshes admin sessions only through the admin flow", async () => {
    repository.findRefreshToken.mockResolvedValue({
      id: "session",
      userId,
      isAdminSession: true,
      revokedAt: null,
      user,
    });
    const result = await service.refresh("admin", true, false);
    expect(result.refreshTtlMs).toBe(60_000);
    expect(repository.rotateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenId: "session",
        isAdminSession: true,
        activity: false,
      }),
    );
    repository.findRefreshToken.mockResolvedValue({
      id: "session",
      userId,
      isAdminSession: false,
      revokedAt: null,
      user,
    });
    await expect(service.refresh("customer", true, true)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  test("reads an admin session without rotating tokens and rejects non-admin principals", async () => {
    await expect(service.getAdminSession({ userId, adminSessionId: "session" })).resolves.toEqual({
      user: { id: userId, email: user.email, roles: ["ADMIN"], profile: null },
    });
    expect(repository.rotateRefreshToken).not.toHaveBeenCalled();
    await expect(service.getAdminSession({ userId, sessionId: "customer" })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    repository.findSessionUser.mockResolvedValue({ ...user, status: "SUSPENDED" });
    await expect(service.getAdminSession({ userId, adminSessionId: "session" })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  test("regular sign-in requires valid credentials to request a code and consumes it for a regular session", async () => {
    const regularUser = { ...user, roles: [{ role: "OWNER" }] };
    repository.findLoginUser.mockResolvedValue(regularUser);
    await expect(service.requestLoginCode(user.email, "wrong")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(email.sendLoginCode).not.toHaveBeenCalled();

    await service.requestLoginCode(user.email, "correct-password");
    const code = email.sendLoginCode.mock.calls[0][1];
    expect(code).toMatch(/^\d{6}$/);
    const storedHash = repository.replaceLoginCode.mock.calls[0][3];
    expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
    expect(storedHash).not.toContain(code);

    await service.login(user.email, "correct-password", code);
    expect(repository.createRegularSession.mock.calls[0][5]).toBe(storedHash);
    expect(repository.createRegularSession.mock.calls[0][2]).toMatch(/^[a-f0-9]{64}$/);
    expect(jwt.signAsync.mock.calls[0][0]).toMatchObject({ sub: userId, sessionId: expect.any(String) });

    repository.findLoginUser.mockResolvedValue(user);
    await expect(service.requestLoginCode(user.email, "correct-password")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(email.sendLoginCode).toHaveBeenCalledTimes(1);
  });
});

test("session creation consumes one unexpired code atomically before issuing a session", async () => {
  const transaction = {
    $queryRaw: jest.fn(),
    refreshToken: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  const repository = new PrismaAuthRepository({ client: { $transaction: async (callback) => callback(transaction) } });
  const args = [
    userId,
    "session",
    "token-hash",
    "admin@example.com",
    "password-hash",
    "code-hash",
    new Date(),
    new Date(),
  ];
  transaction.$queryRaw
    .mockResolvedValueOnce([{ id: userId }])
    .mockResolvedValueOnce([{ id: userId }])
    .mockResolvedValueOnce([]);
  await expect(repository.createAdminSession(...args)).rejects.toMatchObject({ code: "SESSION_INVALID" });
  expect(transaction.refreshToken.create).not.toHaveBeenCalled();
  transaction.$queryRaw
    .mockReset()
    .mockResolvedValueOnce([{ id: userId }])
    .mockResolvedValueOnce([{ id: userId }])
    .mockResolvedValueOnce([{ userId }]);
  await repository.createAdminSession(...args);
  expect(transaction.refreshToken.create).toHaveBeenCalledWith({
    data: expect.objectContaining({ isAdminSession: true }),
  });
  expect(transaction.auditLog.create).toHaveBeenCalledTimes(1);
});

test("regular session creation consumes a valid email code atomically", async () => {
  const transaction = {
    $queryRaw: jest.fn(),
    refreshToken: { create: jest.fn() },
  };
  const repository = new PrismaAuthRepository({ client: { $transaction: async (callback) => callback(transaction) } });
  const args = [
    userId,
    "session",
    "token-hash",
    "user@example.com",
    "password-hash",
    "code-hash",
    new Date(),
    new Date(),
  ];
  transaction.$queryRaw.mockResolvedValueOnce([{ id: userId }]).mockResolvedValueOnce([]);
  await expect(repository.createRegularSession(...args)).rejects.toMatchObject({ code: "SESSION_INVALID" });
  expect(transaction.refreshToken.create).not.toHaveBeenCalled();

  transaction.$queryRaw
    .mockReset()
    .mockResolvedValueOnce([{ id: userId }])
    .mockResolvedValueOnce([{ userId }]);
  await repository.createRegularSession(...args);
  expect(transaction.refreshToken.create).toHaveBeenCalledWith({
    data: expect.objectContaining({ isAdminSession: false }),
  });
});

test("admin and regular login contracts require a six-digit email code", () => {
  expect(adminLoginSchema.safeParse({ email: "admin@example.com", password: "p", code: "123456" }).success).toBe(true);
  expect(adminLoginSchema.safeParse({ email: "admin@example.com", password: "p", code: "12345" }).success).toBe(false);
  expect(loginWithCodeSchema.safeParse({ email: "user@example.com", password: "p", code: "123456" }).success).toBe(
    true,
  );
  expect(loginWithCodeSchema.safeParse({ email: "user@example.com", password: "p" }).success).toBe(false);
});
