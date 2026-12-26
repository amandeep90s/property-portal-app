import { Controller, Get, Header, HttpCode, HttpStatus, Param, Post, UseGuards } from "@nestjs/common";
import { ApiForbiddenResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";

import {
  providerServiceEnquiryListResponseSchema,
  type ProviderServiceEnquiryQuery,
  providerServiceEnquiryQuerySchema,
  type ServiceEnquiryCreateInput,
  serviceEnquiryCreateSchema,
  serviceEnquiryResponseSchema,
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
import { ServiceEnquiriesService } from "@/services/service-enquiries.service.js";

@Controller("services")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Service enquiries")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
export class ServiceEnquiriesController {
  constructor(private readonly enquiries: ServiceEnquiriesService) {}

  @Post(":id/enquiries")
  @HttpCode(HttpStatus.CREATED)
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "Enquire about a published service",
    description:
      "Requires explicit consent to share the customer's profile name, when available, and verified contact details with the provider.",
  })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiAccessAuth()
  @ApiZodResponse(serviceEnquiryResponseSchema, HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(
    @CurrentUser() principal: AuthPrincipal,
    @Param(new ZodValidationPipe(serviceIdSchema)) params: { id: string },
    @ApiValidatedBody(serviceEnquiryCreateSchema) body: ServiceEnquiryCreateInput,
  ) {
    return this.enquiries.create(params.id, principal.userId, body);
  }
}

@Controller("provider/service-enquiries")
@UseGuards(ThrottlerGuard, AccessTokenGuard)
@ApiTags("Service enquiries")
@ApiUnauthorizedResponse({ description: "Authentication is required." })
@ApiForbiddenResponse({
  description: "An active service-provider capability and profile are required.",
})
export class ProviderServiceEnquiriesController {
  constructor(private readonly enquiries: ServiceEnquiriesService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOperation({
    summary: "List service enquiries for the authenticated provider",
    description: "Includes customer contact information only for enquiries with recorded consent.",
  })
  @ApiAccessAuth()
  @ApiZodResponse(providerServiceEnquiryListResponseSchema)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  list(
    @CurrentUser() principal: AuthPrincipal,
    @ApiValidatedQuery(providerServiceEnquiryQuerySchema)
    query: ProviderServiceEnquiryQuery,
  ) {
    return this.enquiries.listForProvider(principal.userId, query);
  }
}
