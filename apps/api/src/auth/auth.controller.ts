import {
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import type { Request, Response } from "express";

import {
  type AdminLoginInput,
  adminLoginSchema,
  type AdminRefreshInput,
  adminRefreshSchema,
  type ChangePasswordInput,
  changePasswordSchema,
  type EmailInput,
  emailSchemaBody,
  type LoginInput,
  loginSchema,
  type LoginWithCodeInput,
  loginWithCodeSchema,
  type MessageResponse,
  messageResponseSchema,
  type RegisterInput,
  registerSchema,
  type ResetPasswordInput,
  resetPasswordSchema,
  type SessionResponse,
  sessionResponseSchema,
  type TokenInput,
  tokenSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_TTL_MS,
} from "@/auth/auth.constants.js";
import { AuthService } from "@/auth/auth.service.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ApiValidatedBody, ApiZodResponse } from "@/common/swagger/schema-decorators.js";

@Controller("auth")
@UseGuards(ThrottlerGuard)
@ApiTags("Authentication")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("admin/session")
  @UseGuards(AccessTokenGuard)
  @Header("Cache-Control", "no-store")
  @ApiCookieAuth("access-token")
  @ApiZodResponse(sessionResponseSchema)
  getAdminSession(@CurrentUser() principal: AuthPrincipal): Promise<SessionResponse> {
    return this.authService.getAdminSession(principal);
  }

  @Post("register")
  @ApiOperation({
    summary: "Register an account",
    description: "Creates a user and sends an email verification link.",
  })
  @ApiZodResponse(
    messageResponseSchema,
    HttpStatus.ACCEPTED,
    "Registration accepted; the response does not reveal whether the email is already registered.",
  )
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  register(
    @ApiValidatedBody(registerSchema)
    body: RegisterInput,
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post("verify-email")
  @ApiOperation({ summary: "Verify an email address" })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Email address verified.")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  verifyEmail(
    @ApiValidatedBody(tokenSchema)
    body: TokenInput,
  ) {
    return this.authService.verifyEmail(body.token);
  }

  @Post("verify-email/resend")
  @ApiOperation({ summary: "Resend an email verification link" })
  @ApiZodResponse(
    messageResponseSchema,
    HttpStatus.ACCEPTED,
    "Request accepted; response avoids disclosing account existence.",
  )
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  resendVerificationEmail(
    @ApiValidatedBody(emailSchemaBody)
    body: EmailInput,
  ) {
    return this.authService.resendVerificationEmail(body.email);
  }

  @Post("login")
  @ApiOperation({
    summary: "Sign in",
    description: "Requires a one-time email code; sets HttpOnly access and refresh cookies.",
  })
  @ApiZodResponse(sessionResponseSchema, HttpStatus.OK, "Signed in; sets HttpOnly access and refresh cookies.")
  @ApiUnauthorizedResponse({ description: "Invalid credentials or email code." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(
    @ApiValidatedBody(loginWithCodeSchema)
    body: LoginWithCodeInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const session = await this.authService.login(body.email, body.password, body.code);
    this.setSessionCookies(response, session.accessToken, session.refreshToken, session.refreshTtlMs);
    return { user: session.user };
  }

  @Post("login/code")
  @ApiOperation({ summary: "Request a regular-account email sign-in code" })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Sign-in code sent.")
  @ApiUnauthorizedResponse({ description: "Invalid credentials." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  requestLoginCode(@ApiValidatedBody(loginSchema) body: LoginInput): Promise<MessageResponse> {
    return this.authService.requestLoginCode(body.email, body.password);
  }

  @Post("admin/login/code")
  @ApiOperation({ summary: "Request an administrator email sign-in code" })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Sign-in code sent.")
  @ApiUnauthorizedResponse({ description: "Invalid administrator credentials." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  requestAdminLoginCode(@ApiValidatedBody(loginSchema) body: LoginInput): Promise<MessageResponse> {
    return this.authService.requestAdminLoginCode(body.email, body.password);
  }

  @Post("admin/login")
  @ApiOperation({
    summary: "Sign in as an administrator",
    description: "Requires a one-time email code; sets an administrator session cookie.",
  })
  @ApiZodResponse(
    sessionResponseSchema,
    HttpStatus.OK,
    "Administrator signed in; sets HttpOnly access and refresh cookies.",
  )
  @ApiUnauthorizedResponse({ description: "Invalid credentials or email code." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async adminLogin(
    @ApiValidatedBody(adminLoginSchema)
    body: AdminLoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const session = await this.authService.adminLogin(body.email, body.password, body.code);
    this.setSessionCookies(response, session.accessToken, session.refreshToken, session.refreshTtlMs);
    return { user: session.user };
  }

  @Post("refresh")
  @ApiOperation({
    summary: "Refresh the session",
    description: "Rotates the refresh token and sets new HttpOnly session cookies.",
  })
  @ApiCookieAuth("refresh-token")
  @ApiZodResponse(sessionResponseSchema, HttpStatus.OK, "Session refreshed.")
  @ApiUnauthorizedResponse({ description: "Refresh session is missing, invalid, or expired." })
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<SessionResponse> {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    if (typeof rawRefreshToken !== "string") {
      this.clearSession(response);
      throw new UnauthorizedException("Refresh session is invalid or expired");
    }

    const session = await this.authService.refresh(rawRefreshToken);
    this.setSessionCookies(response, session.accessToken, session.refreshToken, session.refreshTtlMs);
    return { user: session.user };
  }

  @Post("admin/refresh")
  @ApiOperation({ summary: "Refresh an administrator session" })
  @ApiCookieAuth("refresh-token")
  @ApiZodResponse(sessionResponseSchema, HttpStatus.OK, "Administrator session refreshed.")
  @ApiUnauthorizedResponse({ description: "Refresh session is missing, invalid, or expired." })
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async refreshAdmin(
    @ApiValidatedBody(adminRefreshSchema) body: AdminRefreshInput,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    if (typeof rawRefreshToken !== "string") {
      throw new UnauthorizedException("Refresh session is invalid or expired");
    }
    const session = await this.authService.refresh(rawRefreshToken, true, body.activity);
    this.setSessionCookies(response, session.accessToken, session.refreshToken, session.refreshTtlMs);
    return { user: session.user };
  }

  @Post("logout")
  @ApiOperation({
    summary: "Sign out",
    description: "Revokes the refresh session when present and clears session cookies.",
  })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Signed out.")
  @HttpCode(HttpStatus.OK)
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<MessageResponse> {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    await this.authService.logout(typeof rawRefreshToken === "string" ? rawRefreshToken : undefined);
    return this.clearSession(response);
  }

  @Post("forgot-password")
  @ApiOperation({ summary: "Request a password reset" })
  @ApiZodResponse(
    messageResponseSchema,
    HttpStatus.ACCEPTED,
    "Request accepted; response avoids disclosing account existence.",
  )
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  requestPasswordReset(
    @ApiValidatedBody(emailSchemaBody)
    body: EmailInput,
  ) {
    return this.authService.requestPasswordReset(body.email);
  }

  @Post("reset-password")
  @ApiOperation({ summary: "Reset a password" })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Password reset successfully.")
  @ApiUnauthorizedResponse({ description: "Reset token is invalid or expired." })
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @ApiValidatedBody(resetPasswordSchema)
    body: ResetPasswordInput,
  ) {
    return this.authService.resetPassword(body.token, body.password);
  }

  @Post("change-password")
  @UseGuards(AccessTokenGuard)
  @ApiCookieAuth("access-token")
  @ApiOperation({ summary: "Change the signed-in user's password" })
  @ApiZodResponse(messageResponseSchema, HttpStatus.OK, "Password changed.")
  @ApiUnauthorizedResponse({ description: "Session is invalid or expired." })
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(changePasswordSchema) body: ChangePasswordInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MessageResponse> {
    const accessToken = await this.authService.changePassword(principal, body.currentPassword, body.newPassword);
    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/v1",
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
    });
    return { message: "Password changed." };
  }

  private setSessionCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    refreshTtl = REFRESH_TOKEN_TTL_MS,
  ): void {
    const secure = process.env.NODE_ENV === "production";

    response.cookie(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/v1",
      maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000,
    });
    response.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/v1/auth",
      maxAge: refreshTtl,
    });
  }

  private clearSession(response: Response): MessageResponse {
    const secure = process.env.NODE_ENV === "production";
    response.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/v1",
    });
    response.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      path: "/api/v1/auth",
    });
    return { message: "Signed out" };
  }
}
