import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";

import { ACCESS_TOKEN_COOKIE } from "@/auth/auth.constants.js";
import { AuthService } from "@/auth/auth.service.js";
import type { AuthenticatedRequest } from "@/auth/auth.types.js";

export function accessTokenFromRequest(request: AuthenticatedRequest): string | undefined {
  const authorization = request.headers.authorization;
  const bearerToken =
    typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : undefined;
  const token = bearerToken ?? request.cookies?.[ACCESS_TOKEN_COOKIE];
  return typeof token === "string" ? token : undefined;
}

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = accessTokenFromRequest(request);

    if (!token) {
      throw new UnauthorizedException("Authentication is required");
    }

    request.authPrincipal = await this.authService.verifyAccessToken(token);
    return true;
  }
}
