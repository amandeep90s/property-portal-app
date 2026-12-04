import "reflect-metadata";
import { createHash } from "node:crypto";
import { jest } from "@jest/globals";
import { HttpException, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import * as argon2 from "argon2";
import { generate, generateSecret } from "otplib";
import { adminLoginSchema } from "@repo/contracts";
import { AuthService } from "@/modules/auth/services/auth.service.js";
import { decryptAdminMfaSecret, encryptAdminMfaSecret } from "@/modules/auth/admin-mfa-crypto.js";
import { PrismaAuthRepository } from "@/modules/auth/repositories/prisma-auth.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const encryptionKey = "ab".repeat(32);
const signingKey = "s".repeat(32);

test("admin MFA ciphertext is authenticated and bound to its user", () => {
  const ciphertext = encryptAdminMfaSecret(userId, "JBSWY3DPEHPK3PXP", encryptionKey);
  expect(decryptAdminMfaSecret(userId, ciphertext, encryptionKey)).toBe("JBSWY3DPEHPK3PXP");
  expect(() => decryptAdminMfaSecret("other-user", ciphertext, encryptionKey)).toThrow(
    ServiceUnavailableException,
  );
  expect(() => decryptAdminMfaSecret(userId, ciphertext, "bad-key")).toThrow(
    ServiceUnavailableException,
  );
});

describe("admin sessions", () => {
  let user;
  let secret;
  let repository;
  let jwt;
  let service;
  let lastStep;

  beforeEach(async () => {
    secret = generateSecret();
    user = {
      id: userId,
      email: "admin@example.com",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      passwordHash: await argon2.hash("correct-password"),
      roles: [{ role: "ADMIN" }],
      profile: null,
    };
    lastStep = null;
    repository = {
      countAdminLoginAttempt: jest.fn().mockResolvedValue(1),
      findLoginUser: jest.fn().mockResolvedValue(user),
      findAdminMfaCredential: jest.fn().mockResolvedValue({
        enabledAt: new Date(),
        secretCiphertext: encryptAdminMfaSecret(userId, secret, encryptionKey),
      }),
      createAdminSession: jest.fn(
        async (_userId, _sessionId, _hash, _passwordHash, _ciphertext, step) => {
          if (lastStep && step <= lastStep) throw new UnauthorizedException();
          lastStep = step;
        },
      ),
      findAccessUser: jest.fn().mockResolvedValue(user),
      findAdminSession: jest.fn().mockResolvedValue({ id: "session" }),
      findRefreshToken: jest.fn(),
      revokeRefreshToken: jest.fn().mockResolvedValue({ count: 1 }),
    };
    jwt = {
      signAsync: jest.fn().mockResolvedValue("access"),
      verifyAsync: jest.fn(),
    };
    const config = {
      get: jest.fn((name) => (name === "ADMIN_MFA_ENCRYPTION_KEY" ? encryptionKey : signingKey)),
    };
    service = new AuthService(repository, jwt, config, {});
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test("requires password and TOTP and consumes a code only once", async () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:10Z"));
    const code = await generate({ secret });
    await expect(service.login(user.email, "correct-password")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(service.adminLogin(user.email, "wrong-password", code)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    const previousCode = await generate({ secret, epoch: Date.now() / 1000 - 30 });
    const invalidCode = ["000000", "000001", "000002"].find(
      (candidate) => candidate !== code && candidate !== previousCode,
    );
    await expect(
      service.adminLogin(user.email, "correct-password", invalidCode),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    const session = await service.adminLogin(user.email, "correct-password", code);
    expect(session.user.roles).toEqual(["ADMIN"]);
    expect(jwt.signAsync.mock.calls[0][0]).toMatchObject({
      sub: userId,
      tokenUse: "access",
      adminSessionId: expect.any(String),
    });
    expect(repository.createAdminSession).toHaveBeenCalledWith(
      userId,
      expect.any(String),
      createHash("sha256").update(session.refreshToken).digest("hex"),
      user.passwordHash,
      expect.any(String),
      expect.any(Date),
      expect.any(Date),
    );
    await expect(service.adminLogin(user.email, "correct-password", code)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  test("blocks password-only tokens, revoked sessions and sessions after role changes", async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: userId, tokenUse: "access" });
    await expect(service.verifyAccessToken("old")).rejects.toBeInstanceOf(UnauthorizedException);
    jwt.verifyAsync.mockResolvedValue({
      sub: userId,
      tokenUse: "access",
      adminSessionId: "session",
    });
    await expect(service.verifyAccessToken("admin")).resolves.toEqual({
      userId,
      adminSessionId: "session",
    });
    repository.findAdminSession.mockResolvedValue(null);
    await expect(service.verifyAccessToken("revoked")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    repository.findAccessUser.mockResolvedValue({ ...user, roles: [{ role: "OWNER" }] });
    await expect(service.verifyAccessToken("demoted")).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  test("does not refresh admin sessions or legacy sessions promoted to admin", async () => {
    const stored = {
      id: "session",
      userId,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      isAdminMfa: false,
      user,
    };
    repository.findRefreshToken.mockResolvedValue(stored);
    await expect(service.refresh("old")).rejects.toBeInstanceOf(UnauthorizedException);
    repository.findRefreshToken.mockResolvedValue({
      ...stored,
      isAdminMfa: true,
      user: { ...user, roles: [{ role: "OWNER" }] },
    });
    await expect(service.refresh("admin")).rejects.toBeInstanceOf(UnauthorizedException);
    await service.logout("admin");
    expect(repository.revokeRefreshToken).toHaveBeenCalledWith(
      createHash("sha256").update("admin").digest("hex"),
      expect.any(Date),
    );
  });

  test("enforces the shared account attempt limit", async () => {
    repository.countAdminLoginAttempt.mockResolvedValue(6);
    await expect(
      service.adminLogin(user.email, "correct-password", "123456"),
    ).rejects.toBeInstanceOf(HttpException);
    expect(repository.findLoginUser).not.toHaveBeenCalled();
  });
});

test("admin session creation atomically guards replay and rolls back on reuse", async () => {
  const transaction = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: userId }]),
    adminMfaCredential: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
    refreshToken: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  const repository = new PrismaAuthRepository({
    client: { $transaction: async (callback) => callback(transaction) },
  });
  const step = new Date();
  await expect(
    repository.createAdminSession(
      userId,
      "session",
      "hash",
      "password-hash",
      "cipher",
      step,
      new Date(),
    ),
  ).rejects.toBeInstanceOf(UnauthorizedException);
  expect(transaction.adminMfaCredential.updateMany.mock.calls[0][0].where).toMatchObject({
    userId,
    secretCiphertext: "cipher",
    OR: [{ lastUsedAt: null }, { lastUsedAt: { lt: step } }],
  });
  expect(transaction.refreshToken.create).not.toHaveBeenCalled();
  expect(transaction.auditLog.create).not.toHaveBeenCalled();

  transaction.$queryRaw.mockResolvedValue([]);
  await expect(
    repository.createAdminSession(
      userId,
      "session",
      "hash",
      "old-password-hash",
      "cipher",
      step,
      new Date(),
    ),
  ).rejects.toBeInstanceOf(UnauthorizedException);
  expect(transaction.adminMfaCredential.updateMany).toHaveBeenCalledTimes(1);
});

test("admin login contract requires a six-digit code", () => {
  expect(
    adminLoginSchema.safeParse({ email: "admin@example.com", password: "p", code: "123456" })
      .success,
  ).toBe(true);
  expect(
    adminLoginSchema.safeParse({ email: "admin@example.com", password: "p", code: "12345" })
      .success,
  ).toBe(false);
});
