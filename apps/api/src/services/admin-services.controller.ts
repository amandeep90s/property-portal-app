import { Controller, Get, Header, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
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
  type AdminServiceDecision,
  adminServiceDecisionResponseSchema,
  adminServiceDecisionSchema,
  adminServiceListResponseSchema,
  type AdminServicesQuery,
  adminServicesQuerySchema,
  type ServiceCategoryAdminCreate,
  serviceCategoryAdminCreateSchema,
  serviceCategoryAdminListResponseSchema,
  type ServiceCategoryAdminPatch,
  serviceCategoryAdminPatchSchema,
  serviceCategoryAdminResponseSchema,
  serviceIdSchema,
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

@Controller("admin")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin services")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An admin session and the required scoped permission are required.",
})
export class AdminServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get("services")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List services pending moderation",
    description:
      "Results require a GLOBAL LISTING_MODERATION grant or a CITY grant matching every service-area locality.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminServiceListResponseSchema)
  listServices(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminServicesQuerySchema) query: AdminServicesQuery,
  ) {
    return this.services.listForModeration(principal, query);
  }

  @Patch("services/:id/decision")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Publish or reject a service pending moderation" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminServiceDecisionResponseSchema)
  @ApiNotFoundResponse({ description: "Service not found or outside the moderator's scope." })
  @ApiConflictResponse({ description: "Only services pending review can be decided." })
  decideService(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
    @ApiValidatedBody(adminServiceDecisionSchema) body: AdminServiceDecision,
  ) {
    return this.services.decide(principal, params.id, body);
  }

  @Get("service-categories")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List service categories, including inactive",
    description: "Requires global CONFIGURATION permission.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(serviceCategoryAdminListResponseSchema)
  listCategories(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminServicesQuerySchema) query: AdminServicesQuery,
  ) {
    return this.services.listAdminCategories(principal, query.page, query.pageSize);
  }

  @Post("service-categories")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a service category",
    description: "Requires global CONFIGURATION permission.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(serviceCategoryAdminResponseSchema, HttpStatus.CREATED)
  @ApiConflictResponse({ description: "Category slug already exists." })
  createCategory(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(serviceCategoryAdminCreateSchema) body: ServiceCategoryAdminCreate,
  ) {
    return this.services.createCategory(principal, body);
  }

  @Patch("service-categories/:id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Update a service category",
    description: "Requires global CONFIGURATION permission.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(serviceCategoryAdminResponseSchema)
  @ApiNotFoundResponse({ description: "Service category not found or unavailable." })
  updateCategory(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
    @ApiValidatedBody(serviceCategoryAdminPatchSchema) body: ServiceCategoryAdminPatch,
  ) {
    return this.services.updateCategory(principal, params.id, body);
  }
}
