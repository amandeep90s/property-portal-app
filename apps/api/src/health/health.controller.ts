import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PinoLogger } from "nestjs-pino";
import { PrismaService } from "../infrastructure/database/prisma.service.js";

@Controller("health")
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  @Get("live")
  getLiveness(): { status: "ok" } {
    return { status: "ok" };
  }

  @Get("ready")
  async getReadiness(): Promise<{
    status: "ok";
    dependencies: { database: "ok" };
  }> {
    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
      return { status: "ok", dependencies: { database: "ok" } };
    } catch (error: unknown) {
      this.logger.warn(
        { errorName: error instanceof Error ? error.name : "UnknownError" },
        "Database readiness probe failed",
      );
      throw new ServiceUnavailableException({
        status: "unavailable",
        dependencies: { database: "unavailable" },
      });
    }
  }
}
