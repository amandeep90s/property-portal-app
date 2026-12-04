import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import {
  localityQuerySchema,
  propertyTypeQuerySchema,
  type LocalityQuery,
  type PropertyTypeQuery,
} from "@repo/contracts";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";

@Controller()
@UseGuards(ThrottlerGuard)
export class ListingCatalogController {
  constructor(private readonly drafts: ListingDraftsService) {}

  @Get("property-types")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  propertyTypes(@Query(new ZodValidationPipe(propertyTypeQuerySchema)) query: PropertyTypeQuery) {
    return this.drafts.propertyTypes(query);
  }

  @Get("localities")
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  localities(@Query(new ZodValidationPipe(localityQuerySchema)) query: LocalityQuery) {
    return this.drafts.localities(query);
  }
}
