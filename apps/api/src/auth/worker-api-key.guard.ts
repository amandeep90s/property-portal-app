import { timingSafeEqual } from "node:crypto";

import {
  CanActivate,
  type ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

interface WorkerRequest {
  headers: { authorization?: string };
}

@Injectable()
export class WorkerApiKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>("WORKER_API_SECRET")?.trim() ?? "";
    if (Buffer.byteLength(expected, "utf8") < 32) {
      throw new ServiceUnavailableException("Worker authentication is not configured");
    }

    const request = context.switchToHttp().getRequest<WorkerRequest>();
    const authorization = request.headers.authorization;
    const actual =
      typeof authorization === "string" && authorization.startsWith("Bearer ")
        ? authorization.slice("Bearer ".length)
        : "";
    const expectedBytes = Buffer.from(expected, "utf8");
    const actualBytes = Buffer.from(actual, "utf8");
    if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
      throw new UnauthorizedException("Worker authentication is required");
    }
    return true;
  }
}
