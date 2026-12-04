import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  adminLoginSchema,
  emailSchemaBody,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
  type AdminLoginInput,
  type EmailInput,
  type LoginInput,
  type MessageResponse,
  type RegisterInput,
  type ResetPasswordInput,
  type SessionResponse,
  type TokenInput,
} from "@repo/contracts";
import type { Request, Response } from "express";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  ADMIN_SESSION_TTL_MS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_TTL_MS,
} from "@/auth/auth.constants.js";
import { AuthService } from "@/auth/auth.service.js";

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  register(
    @Body(new ZodValidationPipe(registerSchema))
    body: RegisterInput,
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post("verify-email")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  verifyEmail(
    @Body(new ZodValidationPipe(tokenSchema))
    body: TokenInput,
  ) {
    return this.authService.verifyEmail(body.token);
  }

  @Post("verify-email/resend")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  resendVerificationEmail(
    @Body(new ZodValidationPipe(emailSchemaBody))
    body: EmailInput,
  ) {
    return this.authService.resendVerificationEmail(body.email);
  }

  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema))
    body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const session = await this.authService.login(body.email, body.password);
    this.setSessionCookies(response, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Post("admin/login")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async adminLogin(
    @Body(new ZodValidationPipe(adminLoginSchema))
    body: AdminLoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const session = await this.authService.adminLogin(body.email, body.password, body.code);
    this.setSessionCookies(
      response,
      session.accessToken,
      session.refreshToken,
      ADMIN_SESSION_TTL_MS,
    );
    return { user: session.user };
  }

  @Post("refresh")
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResponse> {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    if (typeof rawRefreshToken !== "string") {
      this.clearSession(response);
      throw new UnauthorizedException("Refresh session is invalid or expired");
    }

    const session = await this.authService.refresh(rawRefreshToken);
    this.setSessionCookies(response, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MessageResponse> {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    await this.authService.logout(
      typeof rawRefreshToken === "string" ? rawRefreshToken : undefined,
    );
    return this.clearSession(response);
  }

  @Post("forgot-password")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  requestPasswordReset(
    @Body(new ZodValidationPipe(emailSchemaBody))
    body: EmailInput,
  ) {
    return this.authService.requestPasswordReset(body.email);
  }

  @Post("reset-password")
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema))
    body: ResetPasswordInput,
  ) {
    return this.authService.resetPassword(body.token, body.password);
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
