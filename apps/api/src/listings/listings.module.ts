import { Module } from "@nestjs/common";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { RateLimitModule } from "@/infrastructure/rate-limit/rate-limit.module.js";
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
import { S3ObjectStorageModule } from "@/infrastructure/storage/s3-object-storage.module.js";
import { ListingImagesController } from "@/listings/listing-images.controller.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";
import { PrismaListingImagesRepository } from "@/listings/repositories/prisma-listing-images.repository.js";
import { ListingEnquiriesController } from "@/listings/listing-enquiries.controller.js";
import { ListingEnquiriesService } from "@/listings/listing-enquiries.service.js";
import { PrismaListingEnquiriesRepository } from "@/listings/repositories/prisma-listing-enquiries.repository.js";
import { ListingDuplicatesController } from "@/listings/listing-duplicates.controller.js";
import { ListingDuplicatesService } from "@/listings/listing-duplicates.service.js";
import { PrismaListingDuplicatesRepository } from "@/listings/repositories/prisma-listing-duplicates.repository.js";
import { ListingReportsController } from "@/listings/listing-reports.controller.js";
import { ListingReportsService } from "@/listings/listing-reports.service.js";
import { PrismaListingReportsRepository } from "@/listings/repositories/prisma-listing-reports.repository.js";
import { SavedListingsController } from "@/listings/saved-listings.controller.js";
import { SavedListingsService } from "@/listings/saved-listings.service.js";
import { PrismaSavedListingsRepository } from "@/listings/repositories/prisma-saved-listings.repository.js";
import { ViewingRequestsController } from "@/listings/viewing-requests.controller.js";
import { ViewingRequestsService } from "@/listings/viewing-requests.service.js";
import { PrismaViewingRequestsRepository } from "@/listings/repositories/prisma-viewing-requests.repository.js";
import { SavedSearchesController } from "@/listings/saved-searches.controller.js";
import { SavedSearchesService } from "@/listings/saved-searches.service.js";
import { PrismaSavedSearchesRepository } from "@/listings/repositories/prisma-saved-searches.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule, VerificationsModule, S3ObjectStorageModule, RateLimitModule],
  controllers: [
    ListingCatalogController,
    ListingDraftsController,
    ListingAuthorizationsController,
    ListingPublicationController,
    ListingImagesController,
    ListingEnquiriesController,
    ListingDuplicatesController,
    ListingReportsController,
    SavedListingsController,
    ViewingRequestsController,
    SavedSearchesController,
  ],
  providers: [
    ListingDraftsService,
    ListingPublicationService,
    ListingAuthorizationsService,
    PrismaListingDraftsRepository,
    PrismaListingPublicationRepository,
    PrismaListingAuthorizationsRepository,
    PrismaListingImagesRepository,
    ListingImagesService,
    ListingEnquiriesService,
    PrismaListingEnquiriesRepository,
    PrismaListingDuplicatesRepository,
    ListingDuplicatesService,
    ListingReportsService,
    PrismaListingReportsRepository,
    SavedListingsService,
    PrismaSavedListingsRepository,
    ViewingRequestsService,
    PrismaViewingRequestsRepository,
    SavedSearchesService,
    PrismaSavedSearchesRepository,
  ],
  exports: [ListingPublicationService, ListingAuthorizationsService, ListingImagesService, ListingDuplicatesService],
})
export class ListingsModule {}
