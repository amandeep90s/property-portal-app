import { Controller, Get, Header, HttpStatus, Param, Patch, Post, UseGuards } from "@nestjs/common";
import {
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import {
  adminPrivacyRequestListResponseSchema,
  adminPrivacyRequestPatchResponseSchema,
  adminPrivacyRequestPatchSchema,
  adminPrivacyRequestQuerySchema,
  privacyRequestCreateSchema,
  privacyRequestIdSchema,
  privacyRequestListQuerySchema,
  privacyRequestListResponseSchema,
  privacyRequestResponseSchema,
  type AdminPrivacyRequestPatch,
  type AdminPrivacyRequestQuery,
  type PrivacyRequestId,
  type PrivacyRequestCreate,
  type PrivacyRequestListQuery,
} from "@repo/contracts";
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
import { PrivacyRequestsService } from "@/privacy/privacy-requests.service.js";

@Controller("privacy-requests")
@UseGuards(AccessTokenGuard)
@ApiTags("Privacy requests")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
export class PrivacyRequestsController {
  constructor(private readonly requests: PrivacyRequestsService) {}

  @Post()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Submit a privacy request for the authenticated account" })
  @ApiAccessAuth()
  @ApiZodResponse(privacyRequestResponseSchema, HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedBody(privacyRequestCreateSchema) input: PrivacyRequestCreate,
  ) {
    return this.requests.create(user, input);
  }

  @Get("me")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List privacy requests for the authenticated account" })
  @ApiAccessAuth()
  @ApiZodResponse(privacyRequestListResponseSchema)
  listMine(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedQuery(privacyRequestListQuerySchema) query: PrivacyRequestListQuery,
  ) {
    return this.requests.listMine(user, query);
  }
}

@Controller("admin/privacy-requests")
@UseGuards(AccessTokenGuard)
@ApiTags("Admin privacy requests")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An admin MFA session and global USER_SUPPORT permission are required.",
})
export class AdminPrivacyRequestsController {
  constructor(private readonly requests: PrivacyRequestsService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "List privacy requests for authorized support administrators" })
  @ApiAccessAuth()
  @ApiZodResponse(adminPrivacyRequestListResponseSchema)
  list(
    @CurrentUser() user: AuthPrincipal,
    @ApiValidatedQuery(adminPrivacyRequestQuerySchema) query: AdminPrivacyRequestQuery,
  ) {
    return this.requests.listAdmin(user, query);
  }

  @Patch(":id")
  @Header("Cache-Control", "no-store")
  @ApiOperation({ summary: "Update the status of a privacy request" })
  @ApiAccessAuth()
  @ApiParam({ name: "id", format: "uuid" })
  @ApiZodResponse(adminPrivacyRequestPatchResponseSchema)
  @ApiNotFoundResponse({ description: "Privacy request not found or status change unavailable." })
  changeStatus(
    @CurrentUser() user: AuthPrincipal,
    @Param(new ZodValidationPipe(privacyRequestIdSchema)) params: PrivacyRequestId,
    @ApiValidatedBody(adminPrivacyRequestPatchSchema) input: AdminPrivacyRequestPatch,
  ) {
    return this.requests.changeStatus(user, params.id, input);
  }
}
