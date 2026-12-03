import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { ZodValidationPipe } from "../common/pipes/zod-validation.pipe.js";
import {
  ACCESS_TOKEN_COOKIE,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_COOKIE,
  REFRESH_TOKEN_TTL_MS,
} from "./auth.constants.js";
import {
  emailSchemaBody,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from "./auth.schemas.js";
import { AuthService } from "./auth.service.js";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @HttpCode(HttpStatus.ACCEPTED)
  register(
    @Body(new ZodValidationPipe(registerSchema))
    body: {
      email: string;
      password: string;
    },
  ) {
    return this.authService.register(body.email, body.password);
  }

  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  verifyEmail(
    @Body(new ZodValidationPipe(tokenSchema))
    body: {
      token: string;
    },
  ) {
    return this.authService.verifyEmail(body.token);
  }

  @Post("verify-email/resend")
  @HttpCode(HttpStatus.ACCEPTED)
  resendVerificationEmail(
    @Body(new ZodValidationPipe(emailSchemaBody))
    body: {
      email: string;
    },
  ) {
    return this.authService.resendVerificationEmail(body.email);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema))
    body: { email: string; password: string },
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.login(body.email, body.password);
    this.setSessionCookies(response, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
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
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const rawRefreshToken = request.cookies?.[REFRESH_TOKEN_COOKIE];
    await this.authService.logout(
      typeof rawRefreshToken === "string" ? rawRefreshToken : undefined,
    );
    return this.clearSession(response);
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.ACCEPTED)
  requestPasswordReset(
    @Body(new ZodValidationPipe(emailSchemaBody))
    body: {
      email: string;
    },
  ) {
    return this.authService.requestPasswordReset(body.email);
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema))
    body: {
      token: string;
      password: string;
    },
  ) {
    return this.authService.resetPassword(body.token, body.password);
  }

  private setSessionCookies(response: Response, accessToken: string, refreshToken: string): void {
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
      maxAge: REFRESH_TOKEN_TTL_MS,
    });
  }

  private clearSession(response: Response): { message: string } {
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
