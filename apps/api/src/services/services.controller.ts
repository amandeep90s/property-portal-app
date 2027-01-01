import { Controller, Get, Header, Param, UseGuards } from "@nestjs/common";
import { ApiNotFoundResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  publicServiceListResponseSchema,
  publicServiceResponseSchema,
  serviceCategoryListResponseSchema,
  serviceIdSchema,
  type ServiceListQuery,
  serviceListQuerySchema,
} from "@repo/contracts";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ApiValidatedQuery, ApiZodResponse } from "@/common/swagger/schema-decorators.js";
import { ServicesService } from "@/services/services.service.js";

@Controller("services")
@UseGuards(ThrottlerGuard)
@ApiTags("Services")
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get("categories")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List active service categories" })
  @ApiZodResponse(serviceCategoryListResponseSchema)
  listCategories() {
    return this.services.listCategories();
  }

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Discover published provider services" })
  @ApiZodResponse(publicServiceListResponseSchema)
  list(@ApiValidatedQuery(serviceListQuerySchema) query: ServiceListQuery) {
    return this.services.listPublic(query);
  }

  @Get(":id")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Get a published provider service",
    description: "Service identifiers are UUIDs; unpublished or unavailable services are not exposed.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(publicServiceResponseSchema)
  @ApiNotFoundResponse({ description: "Service not found." })
  get(@Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string }) {
    return this.services.getPublic(params.id);
  }
}
