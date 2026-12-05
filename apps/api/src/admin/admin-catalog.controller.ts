import { Controller, Get, Header, Param, Patch, Post, UseGuards } from "@nestjs/common";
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
  adminCatalogIdSchema,
  adminCatalogQuerySchema,
  adminLocalityCreateSchema,
  adminLocalityListResponseSchema,
  adminLocalityPatchSchema,
  adminLocalityResponseSchema,
  adminPropertyTypeCreateSchema,
  adminPropertyTypeListResponseSchema,
  adminPropertyTypePatchSchema,
  adminPropertyTypeResponseSchema,
  type AdminCatalogId,
  type AdminCatalogQuery,
  type AdminLocalityCreate,
  type AdminLocalityPatch,
  type AdminPropertyTypeCreate,
  type AdminPropertyTypePatch,
} from "@repo/contracts";
import { AdminCatalogService } from "@/admin/admin-catalog.service.js";
import { AccessTokenGuard } from "@/auth/access-token.guard.js";
import { CurrentUser } from "@/auth/current-user.decorator.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import {
  ApiAccessAuth,
  ApiValidatedBody,
  ApiValidatedQuery,
  ApiZodResponse,
} from "@/common/swagger/schema-decorators.js";

@Controller("admin")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin catalog")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An admin MFA session and applicable configuration permission are required.",
})
export class AdminCatalogController {
  constructor(private readonly catalog: AdminCatalogService) {}

  @Get("property-types")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List property types, including inactive",
    description: "Requires global CONFIGURATION permission.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminPropertyTypeListResponseSchema)
  listPropertyTypes(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminCatalogQuerySchema) query: AdminCatalogQuery,
  ) {
    return this.catalog.listPropertyTypes(principal, query);
  }

  @Post("property-types")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a property type",
    description: "Requires global CONFIGURATION permission. Slugs cannot be changed later.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminPropertyTypeResponseSchema, 201)
  @ApiConflictResponse({ description: "Slug already exists." })
  createPropertyType(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(adminPropertyTypeCreateSchema) body: AdminPropertyTypeCreate,
  ) {
    return this.catalog.createPropertyType(principal, body);
  }

  @Patch("property-types/:id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Update a property type",
    description:
      "Requires global CONFIGURATION permission. Purposes used by listings cannot be removed.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminPropertyTypeResponseSchema)
  @ApiNotFoundResponse({ description: "Property type not found or unavailable." })
  @ApiConflictResponse({ description: "A listing uses a purpose being removed." })
  updatePropertyType(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminCatalogIdSchema)) params: AdminCatalogId,
    @ApiValidatedBody(adminPropertyTypePatchSchema) body: AdminPropertyTypePatch,
  ) {
    return this.catalog.updatePropertyType(principal, params.id, body);
  }

  @Get("localities")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List scoped localities, including inactive",
    description: "Results are restricted to GLOBAL or matching CITY CONFIGURATION grants.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminLocalityListResponseSchema)
  listLocalities(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(adminCatalogQuerySchema) query: AdminCatalogQuery,
  ) {
    return this.catalog.listLocalities(principal, query);
  }

  @Post("localities")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Create a locality",
    description:
      "Requires CONFIGURATION permission for the canonical city. The city and slug cannot be changed later.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(adminLocalityResponseSchema, 201)
  @ApiConflictResponse({ description: "Slug already exists in this city." })
  createLocality(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedBody(adminLocalityCreateSchema) body: AdminLocalityCreate,
  ) {
    return this.catalog.createLocality(principal, body);
  }

  @Patch("localities/:id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Update a locality",
    description: "Requires GLOBAL or matching CITY CONFIGURATION permission.",
  })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminLocalityResponseSchema)
  @ApiNotFoundResponse({ description: "Locality not found or unavailable." })
  updateLocality(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(adminCatalogIdSchema)) params: AdminCatalogId,
    @ApiValidatedBody(adminLocalityPatchSchema) body: AdminLocalityPatch,
  ) {
    return this.catalog.updateLocality(principal, params.id, body);
  }
}
