import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { ApiOperation, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { PinoLogger } from "nestjs-pino";
import { z } from "zod";

import { ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

const healthResponseSchema = z.object({ status: z.literal("ok") });
const readinessResponseSchema = z.object({
  status: z.literal("ok"),
  dependencies: z.object({ database: z.literal("ok") }),
});

@Controller("health")
@ApiTags("Health")
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  @Get("live")
  @ApiOperation({ summary: "Check API liveness" })
  @ApiZodResponse(healthResponseSchema, 200, "API process is live.")
  getLiveness(): { status: "ok" } {
    return { status: "ok" };
  }

  @Get("ready")
  @ApiOperation({
    summary: "Check API readiness",
    description: "Checks that the database is reachable.",
  })
  @ApiZodResponse(readinessResponseSchema, 200, "API and database are ready.")
  @ApiServiceUnavailableResponse({ description: "The database is unavailable." })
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
