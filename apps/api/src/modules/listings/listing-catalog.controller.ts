import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  localityQuerySchema,
  localityListResponseSchema,
  propertyTypeQuerySchema,
  propertyTypeListResponseSchema,
  type LocalityQuery,
  type PropertyTypeQuery,
} from "@repo/contracts";
import { ApiValidatedQuery, ApiZodResponse } from "@/openapi/schema-decorators.js";
import { ListingDraftsService } from "@/modules/listings/services/listing-drafts.service.js";

@Controller()
@UseGuards(ThrottlerGuard)
@ApiTags("Listing catalog")
export class ListingCatalogController {
  constructor(private readonly drafts: ListingDraftsService) {}

  @Get("property-types")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({
    summary: "List available property types",
    description: "Optionally filters property types by listing purpose. Results are paginated.",
  })
  @ApiZodResponse(propertyTypeListResponseSchema)
  propertyTypes(@ApiValidatedQuery(propertyTypeQuerySchema) query: PropertyTypeQuery) {
    return this.drafts.propertyTypes(query);
  }

  @Get("localities")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiOperation({
    summary: "List localities",
    description: "Returns localities for a country, state, and city. Results are paginated.",
  })
  @ApiZodResponse(localityListResponseSchema)
  localities(@ApiValidatedQuery(localityQuerySchema) query: LocalityQuery) {
    return this.drafts.localities(query);
  }
}
