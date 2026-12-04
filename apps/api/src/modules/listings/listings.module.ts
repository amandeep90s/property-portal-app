import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "@/modules/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ListingCatalogController } from "@/modules/listings/listing-catalog.controller.js";
import { ListingDraftsController } from "@/modules/listings/listing-drafts.controller.js";
import { ListingDraftsService } from "@/modules/listings/services/listing-drafts.service.js";
import { PrismaListingDraftsRepository } from "@/modules/listings/repositories/prisma-listing-drafts.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [ListingCatalogController, ListingDraftsController],
  providers: [ListingDraftsService, PrismaListingDraftsRepository, ThrottlerGuard],
})
export class ListingsModule {}
