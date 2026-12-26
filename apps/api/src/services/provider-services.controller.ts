import { Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import {
  providerServiceListResponseSchema,
  providerServiceResponseSchema,
  type ServiceCreateInput,
  serviceCreateSchema,
  serviceIdSchema,
  type ServicePageQuery,
  servicePageQuerySchema,
  serviceSubmitResponseSchema,
  type ServiceUpdateInput,
  serviceUpdateSchema,
} from "@repo/contracts";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";
import { ServicesService } from "@/services/services.service.js";

@Controller("provider/services")
@UseGuards(AccessTokenGuard)
@ApiTags("Provider services")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An active service-provider capability and profile are required.",
})
export class ProviderServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List the authenticated provider's services" })
  @ApiAccessAuth()
  @ApiZodResponse(providerServiceListResponseSchema)
  list(@CurrentUser() principal: AuthPrincipal, @ApiValidatedQuery(servicePageQuerySchema) query: ServicePageQuery) {
    return this.services.listMine(principal, query.page, query.pageSize);
  }

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Create a provider service draft" })
  @ApiAccessAuth()
  @ApiZodResponse(providerServiceResponseSchema, HttpStatus.CREATED)
  create(@CurrentUser() principal: AuthPrincipal, @ApiValidatedBody(serviceCreateSchema) body: ServiceCreateInput) {
    return this.services.create(principal, body);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update an owned provider service draft" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(providerServiceResponseSchema)
  @ApiNotFoundResponse({ description: "Service not found." })
  @ApiConflictResponse({ description: "A service pending review or archived cannot be edited." })
  update(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
    @ApiValidatedBody(serviceUpdateSchema) body: ServiceUpdateInput,
  ) {
    return this.services.update(principal, params.id, body);
  }

  @Post(":id/submit")
  @HttpCode(HttpStatus.ACCEPTED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Submit a provider service for moderation" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(serviceSubmitResponseSchema, HttpStatus.ACCEPTED)
  @ApiNotFoundResponse({ description: "Service not found." })
  @ApiConflictResponse({ description: "Only draft or rejected services can be submitted." })
  submit(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
  ) {
    return this.services.submit(principal, params.id);
  }

  @Delete(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Archive an owned provider service" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(serviceIdSchema)
  @ApiNotFoundResponse({ description: "Service not found." })
  @ApiConflictResponse({ description: "A service pending review cannot be archived." })
  remove(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
  ) {
    return this.services.delete(principal, params.id);
  }
}
