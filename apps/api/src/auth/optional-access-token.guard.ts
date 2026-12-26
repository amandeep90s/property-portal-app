import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";

import { accessTokenFromRequest } from "@/auth/access-token.guard.js";
import { AuthService } from "@/auth/auth.service.js";
import type { AuthenticatedRequest } from "@/auth/auth.types.js";

@Injectable()
export class OptionalAccessTokenGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = accessTokenFromRequest(request);
    if (token) {
      request.authPrincipal = await this.authService.verifyAccessToken(token);
    }
    return true;
  }
}
