import { Module } from "@nestjs/common";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "@/auth/auth.module.js";
import { DatabaseModule } from "@/infrastructure/database/database.module.js";
import { ListingCatalogController } from "@/listings/listing-catalog.controller.js";
import { ListingDraftsController } from "@/listings/listing-drafts.controller.js";
import { ListingDraftsService } from "@/listings/listing-drafts.service.js";
import { PrismaListingDraftsRepository } from "@/listings/repositories/prisma-listing-drafts.repository.js";

@Module({
  imports: [AuthModule, DatabaseModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [ListingCatalogController, ListingDraftsController],
  providers: [ListingDraftsService, PrismaListingDraftsRepository, ThrottlerGuard],
})
export class ListingsModule {}
