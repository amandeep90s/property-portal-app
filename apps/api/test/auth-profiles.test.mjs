import "reflect-metadata";

import { createHash } from "node:crypto";

import { jest } from "@jest/globals";
import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import * as argon2 from "argon2";
import cookieParser from "cookie-parser";
import request from "supertest";

import {
  capabilitiesResponseSchema,
  changePasswordSchema,
  loginSchema,
  messageResponseSchema,
  profileResponseSchema,
  registerSchema,
  resetPasswordSchema,
  sessionResponseSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";
import { ListingPublicationService } from "@/listings/listing-publication.service.js";
import { ProfilesController } from "@/profiles/profiles.controller.js";
import { ProfilesService } from "@/profiles/profiles.service.js";
import { PrismaProfilesRepository } from "@/profiles/repositories/prisma-profiles.repository.js";

const { ThrottlerGuard, ThrottlerModule } = await import("@nestjs/throttler");
const { AuthController } = await import("@/auth/auth.controller.js");

const sessionUser = {
  id: "user-1",
  email: "owner@example.com",
  roles: ["OWNER"],
  profile: { username: "owner", fullName: "Owner", preferredLanguage: "EN" },
};

const publicProfile = {
  username: "owner",
  avatarUrl: null,
  fullName: "Owner",
  fullyVerified: false,
  bio: null,
  location: {
    countryCode: "IN",
    countryName: "India",
    stateCode: "PB",
    stateName: "Punjab",
    cityName: "Pathankot",
  },
  businessName: null,
  businessType: null,
  preferredLanguage: "EN",
  capabilities: ["OWNER"],
};

describe("authentication and profile HTTP boundaries", () => {
  let app;
  let auth;
  let profiles;

  beforeEach(async () => {
    auth = {
      login: jest.fn().mockResolvedValue({
        accessToken: "access",
        refreshToken: "refresh",
        refreshTtlMs: 2_592_000_000,
        user: sessionUser,
      }),
      adminLogin: jest.fn().mockResolvedValue({
        accessToken: "admin-access",
        refreshToken: "admin-refresh",
        refreshTtlMs: 86_400_000,
        user: { ...sessionUser, roles: ["ADMIN"] },
      }),
      requestLoginCode: jest.fn().mockResolvedValue({ message: "Code sent" }),
      requestAdminLoginCode: jest.fn().mockResolvedValue({ message: "Code sent" }),
      register: jest.fn().mockResolvedValue({ message: "Accepted" }),
      verifyEmail: jest.fn().mockResolvedValue({ message: "Verified" }),
      resendVerificationEmail: jest.fn().mockResolvedValue({ message: "Accepted" }),
      requestPasswordReset: jest.fn().mockResolvedValue({ message: "Accepted" }),
      resetPassword: jest.fn().mockResolvedValue({ message: "Reset" }),
      changePassword: jest.fn().mockResolvedValue("new-access"),
      refresh: jest.fn().mockResolvedValue({
        accessToken: "access",
        refreshToken: "refresh",
        refreshTtlMs: 2_592_000_000,
        user: sessionUser,
      }),
      logout: jest.fn().mockResolvedValue({ message: "Signed out" }),
      verifyAccessToken: jest.fn().mockResolvedValue({ userId: "user-1" }),
    };
    profiles = {
      getMine: jest.fn().mockResolvedValue(publicProfile),
      removeCapability: jest.fn().mockResolvedValue({ capabilities: [] }),
    };
    const module = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
      controllers: [AuthController, ProfilesController],
      providers: [
        ThrottlerGuard,
        AccessTokenGuard,
        { provide: AuthService, useValue: auth },
        { provide: ProfilesService, useValue: profiles },
        { provide: ListingPublicationService, useValue: {} },
      ],
    }).compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  test("limits login attempts per IP without consuming the registration limit", async () => {
    const codeResponse = await request(app.getHttpServer())
      .post("/auth/login/code")
      .send({ email: "owner@example.com", password: "password" })
      .expect(200);
    expect(codeResponse.headers["set-cookie"]).toBeUndefined();
    expect(auth.requestLoginCode).toHaveBeenCalledWith("owner@example.com", "password");

    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await request(app.getHttpServer())
        .post("/auth/login")
        .send({ email: "owner@example.com", password: "password", code: "123456" })
        .expect(200);
      expect(sessionResponseSchema.safeParse(response.body).success).toBe(true);
      expect(response.body).toEqual({ user: sessionUser });
      expect(response.headers["set-cookie"]).toHaveLength(2);
      expect(response.headers["set-cookie"].every((cookie) => cookie.includes("HttpOnly"))).toBe(true);
    }

    await request(app.getHttpServer())
      .post("/auth/login")
      .set("X-Forwarded-For", "203.0.113.1")
      .send({ email: "owner@example.com", password: "password", code: "123456" })
      .expect(429);
    expect(auth.login).toHaveBeenCalledTimes(5);

    const registration = await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: "owner@example.com", password: "Long-password-123" })
      .expect(202);
    expect(messageResponseSchema.safeParse(registration.body).success).toBe(true);
  });

  test("does not create a regular session without a six-digit email code", async () => {
    await request(app.getHttpServer())
      .post("/auth/login")
      .send({ email: "owner@example.com", password: "password" })
      .expect(400);
    expect(auth.login).not.toHaveBeenCalled();
  });

  test("requests an admin email code without setting a session and validates login", async () => {
    const codeResponse = await request(app.getHttpServer())
      .post("/auth/admin/login/code")
      .send({ email: "admin@example.com", password: "password" })
      .expect(200);
    expect(codeResponse.headers["set-cookie"]).toBeUndefined();
    expect(auth.requestAdminLoginCode).toHaveBeenCalledWith("admin@example.com", "password");
    await request(app.getHttpServer())
      .post("/auth/admin/login")
      .send({ email: "admin@example.com", password: "password", code: "12345" })
      .expect(400);
    expect(auth.adminLogin).not.toHaveBeenCalled();
    const response = await request(app.getHttpServer())
      .post("/auth/admin/login")
      .send({ email: "admin@example.com", password: "password", code: "123456" })
      .expect(200);
    expect(response.headers["set-cookie"]).toHaveLength(2);
    expect(response.headers["set-cookie"][0]).toContain("Max-Age=900");
    expect(response.headers["set-cookie"][1]).toContain("Max-Age=86400");
    expect(sessionResponseSchema.safeParse(response.body).success).toBe(true);
  });

  test("validates admin refresh activity and keeps it separate from customer refresh", async () => {
    await request(app.getHttpServer())
      .post("/auth/admin/refresh")
      .set("Cookie", "property_refresh=admin-refresh")
      .send({})
      .expect(400);
    await request(app.getHttpServer())
      .post("/auth/admin/refresh")
      .set("Cookie", "property_refresh=admin-refresh")
      .send({ activity: false })
      .expect(200);
    expect(auth.refresh).toHaveBeenCalledWith("admin-refresh", true, false);
  });

  test("changes an admin password through the authenticated access-token endpoint", async () => {
    auth.verifyAccessToken.mockResolvedValueOnce({ userId: "admin-1", adminSessionId: "admin-session" });
    const response = await request(app.getHttpServer())
      .post("/auth/change-password")
      .set("Cookie", "property_access=admin-access")
      .send({ currentPassword: "old-password", newPassword: "Long-password-123!" })
      .expect(200);

    expect(auth.changePassword).toHaveBeenCalledWith(
      { userId: "admin-1", adminSessionId: "admin-session" },
      "old-password",
      "Long-password-123!",
    );
    expect(response.headers["set-cookie"]).toHaveLength(1);
    expect(response.headers["set-cookie"][0]).toContain("property_access=new-access");
    expect(messageResponseSchema.safeParse(response.body).success).toBe(true);
  });

  test.each([
    ["register", { email: "owner@example.com", password: "Long-password-123" }, 5, 202],
    ["verify-email", { token: "t".repeat(43) }, 10, 200],
    ["verify-email/resend", { email: "owner@example.com" }, 5, 202],
    ["forgot-password", { email: "owner@example.com" }, 5, 202],
    ["reset-password", { token: "t".repeat(43), password: "Long-password-123" }, 10, 200],
    ["refresh", {}, 120, 200],
    ["logout", {}, 30, 200],
  ])("enforces the %s limit", async (route, body, limit, status) => {
    for (let attempt = 0; attempt < limit; attempt++) {
      await request(app.getHttpServer())
        .post(`/auth/${route}`)
        .set("Cookie", "property_refresh=refresh")
        .send(body)
        .expect(status);
    }

    await request(app.getHttpServer())
      .post(`/auth/${route}`)
      .set("Cookie", "property_refresh=refresh")
      .send(body)
      .expect(429);
  });

  test("protects the current profile and uses the authenticated principal", async () => {
    await request(app.getHttpServer()).get("/profiles/me").expect(401);
    expect(profiles.getMine).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .get("/profiles/me")
      .set("Cookie", "property_access=valid-access")
      .set("X-User-Id", "another-user")
      .expect(200);
    expect(auth.verifyAccessToken).toHaveBeenCalledWith("valid-access");
    expect(profiles.getMine).toHaveBeenCalledWith("user-1");
    expect(profileResponseSchema.safeParse(response.body).success).toBe(true);
  });

  test("removes a capability only through the authenticated, validated profile endpoint", async () => {
    await request(app.getHttpServer()).delete("/profiles/me/capabilities").send({ capability: "OWNER" }).expect(401);
    expect(profiles.removeCapability).not.toHaveBeenCalled();

    await request(app.getHttpServer())
      .delete("/profiles/me/capabilities")
      .set("Cookie", "property_access=valid-access")
      .send({ capability: "ADMIN" })
      .expect(400);
    expect(profiles.removeCapability).not.toHaveBeenCalled();

    const response = await request(app.getHttpServer())
      .delete("/profiles/me/capabilities")
      .set("Cookie", "property_access=valid-access")
      .set("X-User-Id", "another-user")
      .send({ capability: "OWNER" })
      .expect(200);
    expect(capabilitiesResponseSchema.safeParse(response.body).success).toBe(true);
    expect(response.body).toEqual({ capabilities: [] });
    expect(profiles.removeCapability).toHaveBeenCalledWith("user-1", { capability: "OWNER" });
  });

  test("requires a session and valid passwords for a password change", async () => {
    const body = { currentPassword: "old-password", newPassword: "New-password-123" };
    await request(app.getHttpServer()).post("/auth/change-password").send(body).expect(401);
    await request(app.getHttpServer())
      .post("/auth/change-password")
      .set("Cookie", "property_access=valid-access")
      .send({ ...body, newPassword: "short" })
      .expect(400);
    expect(auth.changePassword).not.toHaveBeenCalled();
    const response = await request(app.getHttpServer())
      .post("/auth/change-password")
      .set("Cookie", "property_access=valid-access")
      .send(body)
      .expect(200);
    expect(auth.changePassword).toHaveBeenCalledWith({ userId: "user-1" }, body.currentPassword, body.newPassword);
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(response.body).toEqual({ message: "Password changed." });
  });

  test("rejects weak new passwords at authentication endpoints", async () => {
    await request(app.getHttpServer())
      .post("/auth/register")
      .send({ email: "owner@example.com", password: "weakpassword" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/auth/reset-password")
      .send({ token: "t".repeat(43), password: "weakpassword" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/auth/change-password")
      .set("Cookie", "property_access=valid-access")
      .send({ currentPassword: "old-password", newPassword: "weakpassword" })
      .expect(400);
    expect(auth.register).not.toHaveBeenCalled();
    expect(auth.resetPassword).not.toHaveBeenCalled();
    expect(auth.changePassword).not.toHaveBeenCalled();
  });
});

describe("session and capability rules", () => {
  test("invalidates old access tokens when the session version changes", async () => {
    const accessUserId = "018f0000-0000-7000-8000-000000000201";
    const accessSessionId = "018f0000-0000-7000-8000-000000000202";
    const accessContext = {
      id: accessUserId,
      status: "ACTIVE",
      sessionVersion: 0,
      emailVerifiedAt: new Date(),
      hasAdminRole: false,
      hasOtherRole: false,
      hasActiveSession: true,
    };
    const repository = {
      findAccessContext: jest.fn().mockResolvedValue(accessContext),
    };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: accessUserId, tokenUse: "access" }) };
    const service = new AuthService(repository, jwt, { get: () => "x".repeat(32) }, {});
    await expect(service.verifyAccessToken("legacy")).rejects.toBeInstanceOf(UnauthorizedException);
    repository.findAccessContext.mockResolvedValue({ ...accessContext, sessionVersion: 1 });
    jwt.verifyAsync.mockResolvedValue({
      sub: accessUserId,
      tokenUse: "access",
      sessionId: accessSessionId,
      sessionVersion: 0,
    });
    await expect(service.verifyAccessToken("stale")).rejects.toBeInstanceOf(UnauthorizedException);
    repository.findAccessContext.mockResolvedValue(accessContext);
    jwt.verifyAsync.mockResolvedValue({
      sub: accessUserId,
      tokenUse: "access",
      sessionId: accessSessionId,
      sessionVersion: 0,
    });
    await expect(service.verifyAccessToken("new")).resolves.toEqual({
      userId: accessUserId,
      sessionId: accessSessionId,
    });
    jwt.verifyAsync.mockResolvedValue({
      sub: accessUserId,
      tokenUse: "access",
      sessionId: "not-a-uuid",
      sessionVersion: 0,
    });
    await expect(service.verifyAccessToken("malformed")).rejects.toBeInstanceOf(UnauthorizedException);
    jwt.verifyAsync.mockResolvedValue({
      sub: accessUserId,
      tokenUse: "access",
      sessionId: accessSessionId,
      sessionVersion: 0,
    });
    repository.findAccessContext.mockResolvedValue({ ...accessContext, hasActiveSession: false });
    await expect(service.verifyAccessToken("revoked")).rejects.toBeInstanceOf(UnauthorizedException);
  });

  test("checks the current password and issues a new access token only after a successful change", async () => {
    const oldHash = await argon2.hash("old-password");
    const repository = {
      findPasswordUser: jest.fn().mockResolvedValue({ passwordHash: oldHash, sessionVersion: 4 }),
      changePassword: jest.fn().mockResolvedValue(undefined),
    };
    const jwt = { signAsync: jest.fn().mockResolvedValue("new-access") };
    const service = new AuthService(repository, jwt, { get: () => "x".repeat(32) }, {});
    const principal = { userId: "user-1", sessionId: "session" };
    await expect(service.changePassword(principal, "wrong", "new-password-123")).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.changePassword).not.toHaveBeenCalled();
    await expect(service.changePassword(principal, "old-password", "new-password-123")).resolves.toBe("new-access");
    const [userId, sessionId, version, previousHash, nextHash, isAdminSession] =
      repository.changePassword.mock.calls[0];
    expect([userId, sessionId, version, previousHash]).toEqual(["user-1", "session", 4, oldHash]);
    expect(await argon2.verify(nextHash, "new-password-123")).toBe(true);
    expect(jwt.signAsync.mock.calls[0][0]).toMatchObject({ sessionId: "session", sessionVersion: 5 });
    expect(isAdminSession).toBe(false);
    await expect(
      service.changePassword({ userId: "user-1", adminSessionId: "admin" }, "old-password", "new-password-123"),
    ).resolves.toBe("new-access");
    const adminCall = repository.changePassword.mock.calls[1];
    expect(adminCall.slice(0, 4)).toEqual(["user-1", "admin", 4, oldHash]);
    expect(adminCall[5]).toBe(true);
    expect(jwt.signAsync.mock.calls[1][0]).toMatchObject({ sessionId: "admin", sessionVersion: 5 });
    await expect(
      service.changePassword({ userId: "user-1" }, "old-password", "new-password-123"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(
      service.changePassword(
        { userId: "user-1", sessionId: "session", adminSessionId: "admin" },
        "old-password",
        "new-password-123",
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  test("changes the password atomically and invalidates other sessions and reset links", async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: "valid" }]),
      user: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      refreshToken: { updateMany: jest.fn() },
      authToken: { updateMany: jest.fn() },
    };
    const repository = new PrismaAuthRepository({ client: { $transaction: (callback) => callback(transaction) } });
    await repository.changePassword("user-1", "session", 4, "old-hash", "new-hash", false);
    expect(transaction.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", passwordHash: "old-hash", sessionVersion: 4 },
      data: { passwordHash: "new-hash", sessionVersion: { increment: 1 } },
    });
    expect(transaction.refreshToken.updateMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      id: { not: "session" },
      revokedAt: null,
    });
    expect(transaction.authToken.updateMany.mock.calls[0][0].where).toEqual({
      userId: "user-1",
      purpose: "PASSWORD_RESET",
      consumedAt: null,
    });
    transaction.user.updateMany.mockResolvedValue({ count: 0 });
    transaction.refreshToken.updateMany.mockClear();
    await expect(
      repository.changePassword("user-1", "session", 4, "old-hash", "new-hash", false),
    ).rejects.toMatchObject({ code: "SESSION_INVALID" });
    expect(transaction.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  test("validates an admin session and keeps it active when changing the password", async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: "valid" }]),
      user: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      refreshToken: { updateMany: jest.fn() },
      authToken: { updateMany: jest.fn() },
    };
    const repository = new PrismaAuthRepository({
      client: { $transaction: (callback) => callback(transaction) },
    });

    await repository.changePassword("admin-1", "admin-session", 4, "old-hash", "new-hash", true);

    expect(transaction.$queryRaw).toHaveBeenCalledTimes(3);
    expect(transaction.$queryRaw.mock.calls[2][3]).toBe(true);
    expect(transaction.refreshToken.updateMany.mock.calls[0][0].where).toEqual({
      userId: "admin-1",
      id: { not: "admin-session" },
      revokedAt: null,
    });
  });

  test("does not create or rotate a session from a stale user snapshot", async () => {
    const transaction = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      refreshToken: { create: jest.fn(), updateMany: jest.fn() },
    };
    const repository = new PrismaAuthRepository({
      client: { $transaction: (callback) => callback(transaction) },
    });
    await expect(
      repository.createRefreshToken("user-1", "session", "hash", new Date(), new Date(), 0),
    ).rejects.toMatchObject({ code: "SESSION_INVALID" });
    await expect(
      repository.rotateRefreshToken({
        tokenId: "token-1",
        userId: "user-1",
        currentHash: "old",
        nextHash: "new",
        sessionVersion: 0,
        isAdminSession: false,
        activity: true,
      }),
    ).rejects.toMatchObject({ code: "SESSION_INVALID" });
    expect(transaction.refreshToken.create).not.toHaveBeenCalled();
    expect(transaction.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  test("rotates a valid refresh token and rejects revoked tokens", async () => {
    const storedToken = {
      id: "token-1",
      userId: "user-1",
      revokedAt: null,
      isAdminSession: false,
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        ...sessionUser,
        status: "ACTIVE",
        sessionVersion: 0,
        emailVerifiedAt: new Date(),
        roles: [{ role: "OWNER" }],
      },
    };
    const repository = {
      findRefreshToken: jest.fn().mockResolvedValue(storedToken),
      rotateRefreshToken: jest.fn().mockResolvedValue(60_000),
    };
    const jwt = { signAsync: jest.fn().mockResolvedValue("new-access") };
    const config = { get: jest.fn().mockReturnValue("x".repeat(32)) };
    const service = new AuthService(repository, jwt, config, {});

    const result = await service.refresh("old-refresh");
    const oldHash = createHash("sha256").update("old-refresh").digest("hex");
    const newHash = createHash("sha256").update(result.refreshToken).digest("hex");
    expect(repository.findRefreshToken).toHaveBeenCalledWith(oldHash);
    expect(repository.rotateRefreshToken).toHaveBeenCalledWith({
      tokenId: "token-1",
      userId: "user-1",
      currentHash: oldHash,
      nextHash: newHash,
      sessionVersion: 0,
      isAdminSession: false,
      activity: true,
    });
    expect(result.refreshToken).not.toBe("old-refresh");
    expect(sessionResponseSchema.safeParse({ user: result.user }).success).toBe(true);

    repository.findRefreshToken.mockResolvedValue({ ...storedToken, revokedAt: new Date() });
    await expect(service.refresh("old-refresh")).rejects.toBeInstanceOf(UnauthorizedException);
    expect(repository.rotateRefreshToken).toHaveBeenCalledTimes(1);
  });

  test("requires a profile and prevents admins from activating seller capabilities", async () => {
    const repository = {
      findUserForCapability: jest.fn().mockResolvedValue(null),
      activateCapability: jest.fn(),
      removeCapability: jest.fn(),
      findRoles: jest.fn(),
    };
    const service = new ProfilesService(repository);

    await expect(service.activateCapability("user-1", { capability: "OWNER" })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    repository.findUserForCapability.mockResolvedValue({
      profile: { userId: "user-1" },
      roles: [{ role: "ADMIN" }],
    });
    await expect(service.activateCapability("user-1", { capability: "OWNER" })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.activateCapability).not.toHaveBeenCalled();

    repository.findUserForCapability.mockResolvedValue({
      profile: { userId: "user-1" },
      roles: [],
    });
    repository.activateCapability.mockResolvedValue(undefined);
    repository.findRoles.mockResolvedValue([{ role: "OWNER" }]);
    const result = await service.activateCapability("user-1", { capability: "OWNER" });
    expect(capabilitiesResponseSchema.safeParse(result).success).toBe(true);
    expect(result).toEqual({ capabilities: ["OWNER"] });
  });

  test("removes a capability for the signed-in user and rejects admin accounts", async () => {
    const repository = {
      findUserForCapability: jest.fn().mockResolvedValue({
        profile: { userId: "user-1" },
        roles: [{ role: "OWNER" }],
      }),
      removeCapability: jest.fn().mockResolvedValue(undefined),
      findRoles: jest.fn().mockResolvedValue([]),
    };
    const service = new ProfilesService(repository);

    await expect(service.removeCapability("user-1", { capability: "OWNER" })).resolves.toEqual({ capabilities: [] });
    expect(repository.removeCapability).toHaveBeenCalledWith("user-1", "OWNER");

    repository.findUserForCapability.mockResolvedValue({
      profile: { userId: "user-1" },
      roles: [{ role: "ADMIN" }],
    });
    await expect(service.removeCapability("user-1", { capability: "OWNER" })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(repository.removeCapability).toHaveBeenCalledTimes(1);
  });
});

test("capability removal blocks unmanaged listings and audits a successful removal", async () => {
  const transaction = {
    userRole: {
      findMany: jest.fn().mockResolvedValue([{ role: "OWNER" }]),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    listing: { findFirst: jest.fn().mockResolvedValue({ id: "listing-1" }) },
    service: { findFirst: jest.fn() },
    auditLog: { create: jest.fn().mockResolvedValue(undefined) },
  };
  const repository = new PrismaProfilesRepository({
    client: { $transaction: (callback) => callback(transaction) },
  });

  await expect(repository.removeCapability("user-1", "OWNER")).rejects.toMatchObject({ code: "CONFLICT" });
  expect(transaction.userRole.deleteMany).not.toHaveBeenCalled();
  expect(transaction.auditLog.create).not.toHaveBeenCalled();

  transaction.listing.findFirst.mockResolvedValue(null);
  await repository.removeCapability("user-1", "OWNER");
  expect(transaction.userRole.deleteMany).toHaveBeenCalledWith({
    where: { userId: "user-1", role: "OWNER" },
  });
  expect(transaction.auditLog.create).toHaveBeenCalledWith({
    data: {
      actorUserId: "user-1",
      action: "USER_CAPABILITY_REMOVED",
      entityType: "USER",
      entityId: "user-1",
      metadata: { capability: "OWNER" },
    },
  });

  transaction.userRole.findMany.mockResolvedValue([{ role: "SERVICE_PROVIDER" }]);
  transaction.service.findFirst.mockResolvedValue({ id: "service-1" });
  await expect(repository.removeCapability("user-1", "SERVICE_PROVIDER")).rejects.toMatchObject({ code: "CONFLICT" });
  expect(transaction.userRole.deleteMany).toHaveBeenCalledTimes(1);
});

test("shared contracts validate request and response boundaries", () => {
  expect(registerSchema.safeParse({ email: "owner@example.com", password: "short" }).success).toBe(false);
  expect(sessionResponseSchema.safeParse({ user: { ...sessionUser, roles: ["UNKNOWN"] } }).success).toBe(false);
  expect(profileResponseSchema.safeParse({ ...publicProfile, preferredLanguage: "OTHER" }).success).toBe(false);
});

test("new passwords enforce length and each character class without changing login", () => {
  const schemas = [
    (password) => registerSchema.safeParse({ email: "owner@example.com", password }),
    (password) => resetPasswordSchema.safeParse({ token: "t".repeat(43), password }),
    (newPassword) => changePasswordSchema.safeParse({ currentPassword: "old-password", newPassword }),
  ];
  const invalid = ["Aa1!aaa", "a1!aaaaa", "A1!AAAAA", "Aa!aaaaa", "Aa1aaaaa", "Aa1 aaaa", `Aa1!${"a".repeat(125)}`];
  for (const parse of schemas) {
    expect(parse("Aa1!aaaa").success).toBe(true);
    expect(parse(`Aa1!${"a".repeat(124)}`).success).toBe(true);
    for (const password of invalid) expect(parse(password).success).toBe(false);
  }
  expect(loginSchema.safeParse({ email: "owner@example.com", password: "legacy" }).success).toBe(true);
});
