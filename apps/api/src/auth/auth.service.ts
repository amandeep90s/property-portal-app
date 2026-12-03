import { Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../infrastructure/database/prisma.service.js";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  EMAIL_TOKEN_TTL_MS,
  PASSWORD_RESET_TOKEN_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
} from "./auth.constants.js";
import { EmailService } from "./email.service.js";
import type {
  AccessTokenPayload,
  AuthPrincipal,
  SessionTokens,
  SessionUser,
} from "./auth.types.js";

const REGISTRATION_MESSAGE =
  "If this email can be registered, a verification message will be sent.";
const INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect";
const INVALID_TOKEN_MESSAGE = "The token is invalid or expired";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  async register(emailInput: string, password: string): Promise<{ message: string }> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const existing = await this.prisma.client.user.findUnique({ where: { email } });

    if (existing) {
      if (existing.status === "PENDING" && !existing.emailVerifiedAt) {
        await this.sendEmailToken(existing.id, email, "EMAIL_VERIFICATION");
      }
      return { message: REGISTRATION_MESSAGE };
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    let user: { id: string };
    try {
      user = await this.prisma.client.user.create({
        data: {
          email,
          passwordHash,
          status: "PENDING",
        },
        select: { id: true },
      });
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        return { message: REGISTRATION_MESSAGE };
      }
      throw error;
    }

    await this.sendEmailToken(user.id, email, "EMAIL_VERIFICATION");
    return { message: REGISTRATION_MESSAGE };
  }

  async resendVerificationEmail(emailInput: string): Promise<{ message: string }> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.client.user.findUnique({
      where: { email },
      select: { id: true, status: true, emailVerifiedAt: true },
    });

    if (user?.status === "PENDING" && !user.emailVerifiedAt) {
      await this.sendEmailToken(user.id, email, "EMAIL_VERIFICATION");
    }

    return { message: REGISTRATION_MESSAGE };
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const authToken = await this.prisma.client.authToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    const now = new Date();

    if (
      !authToken ||
      authToken.purpose !== "EMAIL_VERIFICATION" ||
      authToken.consumedAt ||
      authToken.expiresAt <= now
    ) {
      throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
    }

    await this.prisma.client.$transaction(async (transaction) => {
      const consumed = await transaction.authToken.updateMany({
        where: {
          id: authToken.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
      }

      const activated = await transaction.user.updateMany({
        where: {
          id: authToken.userId,
          status: "PENDING",
          emailVerifiedAt: null,
        },
        data: {
          emailVerifiedAt: now,
          status: "ACTIVE",
        },
      });

      if (activated.count !== 1) {
        throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
      }

      await transaction.authToken.updateMany({
        where: {
          userId: authToken.userId,
          purpose: "EMAIL_VERIFICATION",
          consumedAt: null,
        },
        data: { consumedAt: now },
      });
    });

    return { message: "Email verified. You can now sign in." };
  }

  async login(emailInput: string, password: string): Promise<SessionTokens> {
    const secret = this.accessTokenSecret();
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.client.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        status: true,
        emailVerifiedAt: true,
        passwordHash: true,
        roles: { select: { role: true } },
        profile: {
          select: {
            username: true,
            fullName: true,
            preferredLanguage: true,
          },
        },
      },
    });

    const passwordMatches =
      user?.passwordHash !== null &&
      user?.passwordHash !== undefined &&
      (await argon2.verify(user.passwordHash, password));

    if (!user || !passwordMatches || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    return this.createSession(user, secret);
  }

  async refresh(rawRefreshToken: string): Promise<SessionTokens> {
    const secret = this.accessTokenSecret();
    const tokenHash = hashToken(rawRefreshToken);
    const storedToken = await this.prisma.client.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            status: true,
            emailVerifiedAt: true,
            roles: { select: { role: true } },
            profile: {
              select: {
                username: true,
                fullName: true,
                preferredLanguage: true,
              },
            },
          },
        },
      },
    });
    const now = new Date();

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt <= now ||
      storedToken.user.status !== "ACTIVE" ||
      !storedToken.user.emailVerifiedAt
    ) {
      throw new UnauthorizedException("Refresh session is invalid or expired");
    }

    const nextRefreshToken = randomBytes(32).toString("base64url");
    const nextRefreshTokenHash = hashToken(nextRefreshToken);
    const nextExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_MS);
    const accessToken = await this.createAccessToken(storedToken.user, secret);

    await this.prisma.client.$transaction(async (transaction) => {
      const revoked = await transaction.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { revokedAt: now },
      });

      if (revoked.count !== 1) {
        throw new UnauthorizedException("Refresh session is invalid or expired");
      }

      await transaction.refreshToken.create({
        data: {
          userId: storedToken.userId,
          tokenHash: nextRefreshTokenHash,
          expiresAt: nextExpiresAt,
        },
      });
    });

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      user: toSessionResponse(storedToken.user),
    };
  }

  async logout(rawRefreshToken?: string): Promise<{ message: string }> {
    if (rawRefreshToken) {
      await this.prisma.client.refreshToken.updateMany({
        where: {
          tokenHash: hashToken(rawRefreshToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    return { message: "Signed out" };
  }

  async requestPasswordReset(emailInput: string): Promise<{ message: string }> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.client.user.findUnique({
      where: { email },
      select: { id: true, email: true, status: true, emailVerifiedAt: true },
    });

    if (user?.status === "ACTIVE" && user.emailVerifiedAt && user.email) {
      await this.sendEmailToken(user.id, user.email, "PASSWORD_RESET");
    }

    return {
      message: "If the account can be recovered, password reset instructions will be sent.",
    };
  }

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const authToken = await this.prisma.client.authToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    const now = new Date();

    if (
      !authToken ||
      authToken.purpose !== "PASSWORD_RESET" ||
      authToken.consumedAt ||
      authToken.expiresAt <= now
    ) {
      throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.prisma.client.$transaction(async (transaction) => {
      const consumed = await transaction.authToken.updateMany({
        where: {
          id: authToken.id,
          consumedAt: null,
          expiresAt: { gt: now },
        },
        data: { consumedAt: now },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
      }

      await transaction.user.update({
        where: { id: authToken.userId },
        data: { passwordHash },
      });
      await transaction.refreshToken.updateMany({
        where: { userId: authToken.userId, revokedAt: null },
        data: { revokedAt: now },
      });
      await transaction.authToken.updateMany({
        where: {
          userId: authToken.userId,
          purpose: "PASSWORD_RESET",
          consumedAt: null,
        },
        data: { consumedAt: now },
      });
    });

    return { message: "Password updated. Please sign in again." };
  }

  async verifyAccessToken(token: string): Promise<AuthPrincipal> {
    const secret = this.accessTokenSecret();
    let payload: AccessTokenPayload;

    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, { secret });
    } catch {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    if (payload.tokenUse !== "access" || typeof payload.sub !== "string") {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    const user = await this.prisma.client.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, status: true, emailVerifiedAt: true },
    });

    if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    return { userId: user.id };
  }

  private async sendEmailToken(
    userId: string,
    email: string,
    purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET",
  ): Promise<void> {
    const rawToken = randomBytes(32).toString("base64url");
    const now = new Date();
    const ttl = purpose === "EMAIL_VERIFICATION" ? EMAIL_TOKEN_TTL_MS : PASSWORD_RESET_TOKEN_TTL_MS;

    await this.prisma.client.$transaction(async (transaction) => {
      await transaction.authToken.updateMany({
        where: { userId, purpose, consumedAt: null },
        data: { consumedAt: now },
      });
      await transaction.authToken.create({
        data: {
          userId,
          purpose,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(now.getTime() + ttl),
        },
      });
    });

    if (purpose === "EMAIL_VERIFICATION") {
      await this.email.sendVerificationEmail(email, rawToken);
    } else {
      await this.email.sendPasswordResetEmail(email, rawToken);
    }
  }

  private async createSession(user: SessionUser, secret: string): Promise<SessionTokens> {
    const refreshToken = randomBytes(32).toString("base64url");
    const refreshExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    const accessToken = await this.createAccessToken(user, secret);

    await this.prisma.client.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: toSessionResponse(user),
    };
  }

  private async createAccessToken(user: SessionUser, secret: string): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, tokenUse: "access" } satisfies AccessTokenPayload, {
      secret,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });
  }

  private accessTokenSecret(): string {
    const secret = this.config.get<string>("JWT_ACCESS_SECRET");
    if (!secret || secret.trim().length < 32) {
      throw new ServiceUnavailableException(
        "Authentication is not configured with a sufficiently strong signing secret",
      );
    }

    return secret;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toSessionResponse(user: SessionUser): SessionTokens["user"] {
  return {
    id: user.id,
    email: user.email,
    roles: user.roles.map(({ role }) => role),
    profile: user.profile
      ? {
          username: user.profile.username,
          fullName: user.profile.fullName,
          preferredLanguage: user.profile.preferredLanguage,
        }
      : null,
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
