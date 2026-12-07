import { Global, Logger, Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { Redis } from "ioredis";
import { RateLimitStorage } from "@/infrastructure/rate-limit/rate-limit-storage.js";

@Global()
@Module({
  providers: [
    {
      provide: RateLimitStorage,
      useFactory: () => {
        const redisUrl = process.env.REDIS_URL?.trim();
        if (!redisUrl) {
          if (process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test") {
            throw new Error("REDIS_URL is required outside development and test for shared rate limiting");
          }
          if (process.env.NODE_ENV !== "test") {
            new Logger(RateLimitStorage.name).warn(
              "REDIS_URL is not set; rate limits use process-local memory in local development",
            );
          }
          return new RateLimitStorage();
        }

        const client = new Redis(redisUrl, {
          enableOfflineQueue: false,
          lazyConnect: true,
          maxRetriesPerRequest: 1,
        });
        return new RateLimitStorage(client);
      },
    },
  ],
  exports: [RateLimitStorage],
})
export class RateLimitStorageModule {}

@Global()
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [RateLimitStorageModule],
      inject: [RateLimitStorage],
      useFactory: (storage: RateLimitStorage) => ({
        throttlers: [{ ttl: 60_000, limit: 30 }],
        storage: storage.isShared ? storage : undefined,
      }),
    }),
  ],
  exports: [ThrottlerModule],
})
export class RateLimitModule {}
