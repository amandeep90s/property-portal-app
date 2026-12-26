import { Body, Controller, HttpCode, Post, UseGuards } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { z } from "zod";

import { LISTING_MEDIA_CLEANUP_MODES } from "@repo/db";
import { WorkerApiKeyGuard } from "@/auth/worker-api-key.guard.js";
import { ZodValidationPipe } from "@/common/pipes/zod-validation.pipe.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";

const listingMediaCleanupRequestSchema = z
  .object({
    listingId: z.string().uuid(),
    imageIds: z.array(z.string().uuid()).min(1).max(20),
    mode: z.enum(LISTING_MEDIA_CLEANUP_MODES),
  })
  .strict()
  .refine(({ imageIds }) => new Set(imageIds).size === imageIds.length);

type ListingMediaCleanupRequest = z.infer<typeof listingMediaCleanupRequestSchema>;

@Controller("internal/listing-media-cleanup")
@ApiExcludeController()
@UseGuards(WorkerApiKeyGuard)
export class InternalListingMediaCleanupController {
  constructor(private readonly images: ListingImagesService) {}

  @Post()
  @HttpCode(204)
  async cleanup(
    @Body(new ZodValidationPipe(listingMediaCleanupRequestSchema)) request: ListingMediaCleanupRequest,
  ): Promise<void> {
    await this.images.processCleanupRequest(request.listingId, request.imageIds, request.mode);
  }
}
