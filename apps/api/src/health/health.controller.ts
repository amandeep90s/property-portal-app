import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";
import { PinoLogger } from "nestjs-pino";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Controller("health")
@ApiTags("Health")
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: PinoLogger,
  ) {}

  @Get("live")
  @ApiOperation({ summary: "Check API liveness" })
  @ApiOkResponse({
    description: "API process is live.",
    schema: { type: "object", properties: { status: { type: "string", enum: ["ok"] } } },
  })
  getLiveness(): { status: "ok" } {
    return { status: "ok" };
  }

  @Get("ready")
  @ApiOperation({
    summary: "Check API readiness",
    description: "Checks that the database is reachable.",
  })
  @ApiOkResponse({
    description: "API and database are ready.",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["ok"] },
        dependencies: {
          type: "object",
          properties: { database: { type: "string", enum: ["ok"] } },
        },
      },
    },
  })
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
