import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ListingCatalogController } from "@/listings/listing-catalog.controller.js";
import { ListingDraftsController } from "@/listings/listing-drafts.controller.js";
import { ListingPublicationController } from "@/listings/listing-publication.controller.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";
import { ListingPublicationService } from "@/listings/listing-publication.service.js";
import { PrismaListingDraftsRepository } from "@/listings/repositories/prisma-listing-drafts.repository.js";
import { PrismaListingPublicationRepository } from "@/listings/repositories/prisma-listing-publication.repository.js";
import { ListingAuthorizationsController } from "@/listings/listing-authorizations.controller.js";
import { ListingAuthorizationsService } from "@/listings/listing-authorizations.service.js";
import { PrismaListingAuthorizationsRepository } from "@/listings/repositories/prisma-listing-authorizations.repository.js";
import { VerificationsModule } from "@/verifications/verifications.module.js";

@Module({
  imports: [AuthModule, DatabaseModule, VerificationsModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [
    ListingCatalogController,
    ListingDraftsController,
    ListingAuthorizationsController,
    ListingPublicationController,
  ],
  providers: [
    ListingDraftsService,
    ListingPublicationService,
    ListingAuthorizationsService,
    PrismaListingDraftsRepository,
    PrismaListingPublicationRepository,
    PrismaListingAuthorizationsRepository,
    ThrottlerGuard,
  ],
  exports: [ListingPublicationService, ListingAuthorizationsService],
})
export class ListingsModule {}
