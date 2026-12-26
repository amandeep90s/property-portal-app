import { Controller, Get, Header, Param } from "@nestjs/common";
import { ApiNotFoundResponse, ApiOperation, ApiParam, ApiTags } from "@nestjs/swagger";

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
@ApiTags("Services")
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get("categories")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List active service categories" })
  @ApiZodResponse(serviceCategoryListResponseSchema)
  listCategories() {
    return this.services.listCategories();
  }

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Discover published provider services" })
  @ApiZodResponse(publicServiceListResponseSchema)
  list(@ApiValidatedQuery(serviceListQuerySchema) query: ServiceListQuery) {
    return this.services.listPublic(query);
  }

  @Get(":id")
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
