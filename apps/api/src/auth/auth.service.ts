import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { MessageResponse } from "@repo/contracts";
import * as argon2 from "argon2";
import { createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  ADMIN_LOGIN_CODE_TTL_MS,
  ADMIN_SESSION_TTL_MS,
  EMAIL_TOKEN_TTL_MS,
  PASSWORD_RESET_TOKEN_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
} from "@/auth/auth.constants.js";
import { EmailService } from "@/auth/email.service.js";
import { PrismaAuthRepository } from "@/auth/repositories/prisma-auth.repository.js";
import type { AccessTokenPayload, AuthPrincipal, SessionTokens, SessionUser } from "@/auth/auth.types.js";

const REGISTRATION_MESSAGE = "If this email can be registered, a verification message will be sent.";
const INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect";
const INVALID_ADMIN_CREDENTIALS_MESSAGE = "Email, password or authentication code is incorrect";
const INVALID_TOKEN_MESSAGE = "The token is invalid or expired";

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: PrismaAuthRepository,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly email: EmailService,
  ) {}

  async register(emailInput: string, password: string): Promise<MessageResponse> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const existing = await this.authRepository.findUserByEmail(email);

    if (existing) {
      if (existing.status === "PENDING" && !existing.emailVerifiedAt) {
        await this.sendEmailToken(existing.id, email, "EMAIL_VERIFICATION");
      }
      return { message: REGISTRATION_MESSAGE };
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    let user: { id: string };
    try {
      user = await this.authRepository.createPendingUser(email, passwordHash);
    } catch (error: unknown) {
      if (isUniqueConstraintError(error)) {
        return { message: REGISTRATION_MESSAGE };
      }
      throw error;
    }

    await this.sendEmailToken(user.id, email, "EMAIL_VERIFICATION");
    return { message: REGISTRATION_MESSAGE };
  }

  async resendVerificationEmail(emailInput: string): Promise<MessageResponse> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const user = await this.authRepository.findVerificationUser(email);

    if (user?.status === "PENDING" && !user.emailVerifiedAt) {
      await this.sendEmailToken(user.id, email, "EMAIL_VERIFICATION");
    }

    return { message: REGISTRATION_MESSAGE };
  }

  async verifyEmail(token: string): Promise<MessageResponse> {
    const authToken = await this.authRepository.findAuthToken(hashToken(token));
    const now = new Date();

    if (
      !authToken ||
      authToken.purpose !== "EMAIL_VERIFICATION" ||
      authToken.consumedAt ||
      authToken.expiresAt <= now
    ) {
      throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
    }

    await this.authRepository.verifyEmail(authToken.id, authToken.userId, now);

    return { message: "Email verified. You can now sign in." };
  }

  async login(emailInput: string, password: string): Promise<SessionTokens> {
    const secret = this.accessTokenSecret();
    const email = emailInput.trim().toLowerCase();
    const user = await this.authRepository.findLoginUser(email);

    const passwordMatches =
      user?.passwordHash !== null &&
      user?.passwordHash !== undefined &&
      (await argon2.verify(user.passwordHash, password));

    if (!user || !passwordMatches || user.status !== "ACTIVE" || !user.emailVerifiedAt || hasAdminRole(user)) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    return this.createSession(user, secret);
  }

  private async authenticateAdminPassword(emailInput: string, password: string) {
    const signingSecret = this.accessTokenSecret();
    const email = emailInput.trim().toLowerCase();
    const identityHash = createHmac("sha256", signingSecret).update(email).digest("hex");
    const attempts = await this.authRepository.countAdminLoginAttempt(identityHash);
    if (attempts > 5) {
      throw new HttpException("Too many admin login attempts", HttpStatus.TOO_MANY_REQUESTS);
    }

    const user = await this.authRepository.findLoginUser(email);
    const passwordMatches =
      user?.passwordHash !== null &&
      user?.passwordHash !== undefined &&
      (await argon2.verify(user.passwordHash, password));
    if (
      !user ||
      !passwordMatches ||
      !user.passwordHash ||
      !user.email ||
      user.status !== "ACTIVE" ||
      !user.emailVerifiedAt ||
      !hasAdminRole(user) ||
      user.roles.some(({ role }) => role !== "ADMIN")
    ) {
      throw new UnauthorizedException(INVALID_ADMIN_CREDENTIALS_MESSAGE);
    }

    return { user, signingSecret, passwordHash: user.passwordHash, adminEmail: user.email };
  }

  async requestAdminLoginCode(email: string, password: string): Promise<MessageResponse> {
    this.email.assertConfigured();
    const { user, signingSecret, passwordHash, adminEmail } = await this.authenticateAdminPassword(email, password);
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const codeHash = adminLoginCodeHash(signingSecret, user.id, adminEmail, passwordHash, code);
    await this.authRepository.replaceAdminLoginCode(
      user.id,
      adminEmail,
      passwordHash,
      codeHash,
      new Date(Date.now() + ADMIN_LOGIN_CODE_TTL_MS),
    );
    try {
      await this.email.sendAdminLoginCode(adminEmail, code);
    } catch (error) {
      await this.authRepository.deleteAdminLoginCode(user.id, codeHash);
      throw error;
    }
    return { message: "A sign-in code has been sent to your email address." };
  }

  async adminLogin(email: string, password: string, code: string): Promise<SessionTokens> {
    const { user, signingSecret, passwordHash, adminEmail } = await this.authenticateAdminPassword(email, password);
    const sessionId = randomUUID();
    const refreshToken = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + ADMIN_SESSION_TTL_MS);
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, tokenUse: "access", adminSessionId: sessionId } satisfies AccessTokenPayload,
      { secret: signingSecret, expiresIn: ACCESS_TOKEN_TTL_SECONDS },
    );
    await this.authRepository.createAdminSession(
      user.id,
      sessionId,
      hashToken(refreshToken),
      adminEmail,
      passwordHash,
      adminLoginCodeHash(signingSecret, user.id, adminEmail, passwordHash, code),
      expiresAt,
    );
    return { accessToken, refreshToken, user: toSessionResponse(user) };
  }

  async refresh(rawRefreshToken: string): Promise<SessionTokens> {
    const secret = this.accessTokenSecret();
    const tokenHash = hashToken(rawRefreshToken);
    const storedToken = await this.authRepository.findRefreshToken(tokenHash);
    const now = new Date();

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.isAdminSession ||
      storedToken.expiresAt <= now ||
      storedToken.user.status !== "ACTIVE" ||
      !storedToken.user.emailVerifiedAt ||
      hasAdminRole(storedToken.user)
    ) {
      throw new UnauthorizedException("Refresh session is invalid or expired");
    }

    const nextRefreshToken = randomBytes(32).toString("base64url");
    const nextRefreshTokenHash = hashToken(nextRefreshToken);
    const nextExpiresAt = new Date(now.getTime() + REFRESH_TOKEN_TTL_MS);
    const accessToken = await this.createAccessToken(storedToken.user, secret);

    await this.authRepository.rotateRefreshToken(
      storedToken.id,
      storedToken.userId,
      nextRefreshTokenHash,
      nextExpiresAt,
      now,
      storedToken.user.sessionVersion,
    );

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      user: toSessionResponse(storedToken.user),
    };
  }

  async logout(rawRefreshToken?: string): Promise<MessageResponse> {
    if (rawRefreshToken) {
      await this.authRepository.revokeRefreshToken(hashToken(rawRefreshToken), new Date());
    }

    return { message: "Signed out" };
  }

  async requestPasswordReset(emailInput: string): Promise<MessageResponse> {
    this.email.assertConfigured();
    const email = emailInput.trim().toLowerCase();
    const user = await this.authRepository.findRecoveryUser(email);

    if (user?.status === "ACTIVE" && user.emailVerifiedAt && user.email) {
      await this.sendEmailToken(user.id, user.email, "PASSWORD_RESET");
    }

    return {
      message: "If the account can be recovered, password reset instructions will be sent.",
    };
  }

  async resetPassword(token: string, password: string): Promise<MessageResponse> {
    const authToken = await this.authRepository.findAuthToken(hashToken(token));
    const now = new Date();

    if (!authToken || authToken.purpose !== "PASSWORD_RESET" || authToken.consumedAt || authToken.expiresAt <= now) {
      throw new UnauthorizedException(INVALID_TOKEN_MESSAGE);
    }

    const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
    await this.authRepository.resetPassword(authToken.id, authToken.userId, passwordHash, now);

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

    const user = await this.authRepository.findAccessUser(payload.sub);

    if (!user || user.status !== "ACTIVE" || !user.emailVerifiedAt) {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    if (hasAdminRole(user)) {
      if (
        user.roles.some(({ role }) => role !== "ADMIN") ||
        typeof payload.adminSessionId !== "string" ||
        !(await this.authRepository.findAdminSession(user.id, payload.adminSessionId, new Date()))
      ) {
        throw new UnauthorizedException("Access session is invalid or expired");
      }
    } else if (
      payload.adminSessionId !== undefined ||
      (payload.sessionVersion === undefined ? 0 : payload.sessionVersion) !== user.sessionVersion
    ) {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    return hasAdminRole(user) ? { userId: user.id, adminSessionId: payload.adminSessionId } : { userId: user.id };
  }

  private async sendEmailToken(
    userId: string,
    email: string,
    purpose: "EMAIL_VERIFICATION" | "PASSWORD_RESET",
  ): Promise<void> {
    const rawToken = randomBytes(32).toString("base64url");
    const now = new Date();
    const ttl = purpose === "EMAIL_VERIFICATION" ? EMAIL_TOKEN_TTL_MS : PASSWORD_RESET_TOKEN_TTL_MS;

    await this.authRepository.replaceAuthToken(
      userId,
      purpose,
      hashToken(rawToken),
      new Date(now.getTime() + ttl),
      now,
    );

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

    await this.authRepository.createRefreshToken(
      user.id,
      hashToken(refreshToken),
      refreshExpiresAt,
      user.sessionVersion,
    );

    return {
      accessToken,
      refreshToken,
      user: toSessionResponse(user),
    };
  }

  private async createAccessToken(user: SessionUser, secret: string): Promise<string> {
    return this.jwt.signAsync(
      {
        sub: user.id,
        tokenUse: "access",
        sessionVersion: user.sessionVersion,
      } satisfies AccessTokenPayload,
      { secret, expiresIn: ACCESS_TOKEN_TTL_SECONDS },
    );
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

function adminLoginCodeHash(secret: string, userId: string, email: string, passwordHash: string, code: string): string {
  return createHmac("sha256", secret)
    .update(JSON.stringify(["admin-email-login", userId, email, passwordHash, code]))
    .digest("hex");
}

function hasAdminRole(user: { roles: { role: string }[] }): boolean {
  return user.roles.some(({ role }) => role === "ADMIN");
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
