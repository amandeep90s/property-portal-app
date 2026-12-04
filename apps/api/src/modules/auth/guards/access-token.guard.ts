import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { AuthService } from "@/modules/auth/services/auth.service.js";
import { ACCESS_TOKEN_COOKIE } from "@/modules/auth/auth.constants.js";
import type { AuthenticatedRequest } from "@/modules/auth/auth.types.js";

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const bearerToken =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length)
        : undefined;
    const token = bearerToken ?? request.cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token || typeof token !== "string") {
      throw new UnauthorizedException("Authentication is required");
    }

    request.authPrincipal = await this.authService.verifyAccessToken(token);
    return true;
  }
}
