import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import type { ThrottlerStorage } from "@nestjs/throttler";

interface RateLimitStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

export interface RateLimitRedisClient {
  connect(): Promise<unknown>;
  disconnect(): void;
  eval(script: string, numberOfKeys: number, ...args: Array<string | number>): Promise<unknown>;
  ping(): Promise<string>;
  quit(): Promise<unknown>;
  status: string;
}

const incrementScript = `
local blockedTtl = redis.call('PTTL', KEYS[2])
local totalHits = tonumber(redis.call('GET', KEYS[1])) or 0

if blockedTtl > 0 then
  return {totalHits, redis.call('PTTL', KEYS[1]), 1, blockedTtl}
end

totalHits = redis.call('INCR', KEYS[1])
local ttl = redis.call('PTTL', KEYS[1])
if totalHits == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end

local isBlocked = 0
local blockTtl = 0
if totalHits > tonumber(ARGV[2]) then
  blockTtl = tonumber(ARGV[3])
  if blockTtl > ttl then
    redis.call('PEXPIRE', KEYS[1], blockTtl)
  end
  redis.call('SET', KEYS[2], '1', 'PX', blockTtl)
  ttl = redis.call('PTTL', KEYS[1])
  isBlocked = 1
end

return {totalHits, ttl, isBlocked, blockTtl}
`;

@Injectable()
export class RateLimitStorage implements ThrottlerStorage, OnModuleInit, OnModuleDestroy {
  constructor(private readonly client?: RateLimitRedisClient) {}

  get isShared(): boolean {
    return this.client !== undefined;
  }

  async onModuleInit(): Promise<void> {
    if (!this.client) {
      return;
    }

    try {
      await this.client.connect();
      await this.client.ping();
    } catch (error) {
      this.client.disconnect();
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.client) {
      return;
    }

    if (this.client.status === "ready") {
      await this.client.quit();
      return;
    }

    this.client.disconnect();
  }

  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<RateLimitStorageRecord> {
    if (!this.client) {
      throw new Error("Shared rate-limit storage is not configured");
    }

    const environment = process.env.NODE_ENV ?? "development";
    const storageKey = `property-api:${environment}:throttler:${throttlerName}:${key}`;
    const response = await this.client.eval(
      incrementScript,
      2,
      storageKey,
      `${storageKey}:block`,
      ttl,
      limit,
      blockDuration,
    );

    if (
      !Array.isArray(response) ||
      response.length !== 4 ||
      response.some((value) => typeof value !== "number" || !Number.isSafeInteger(value)) ||
      response[0] < 0 ||
      (response[2] !== 0 && response[2] !== 1)
    ) {
      throw new Error("Redis returned an invalid rate-limit record");
    }

    const [totalHits, timeToExpireMs, isBlocked, timeToBlockExpireMs] = response;
    return {
      totalHits,
      timeToExpire: Math.max(0, Math.ceil(timeToExpireMs / 1000)),
      isBlocked: isBlocked === 1,
      timeToBlockExpire: Math.max(0, Math.ceil(timeToBlockExpireMs / 1000)),
    };
  }
}
