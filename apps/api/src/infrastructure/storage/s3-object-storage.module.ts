import { Module } from "@nestjs/common";

import { S3ObjectStorageService } from "@/infrastructure/storage/s3-object-storage.service.js";

@Module({
  providers: [S3ObjectStorageService],
  exports: [S3ObjectStorageService],
})
export class S3ObjectStorageModule {}
