import { jest } from "@jest/globals";

import { RateLimitStorage } from "@/infrastructure/rate-limit/rate-limit-storage.js";

describe("shared rate-limit storage", () => {
  test("uses a namespaced Redis key and converts expiry values to seconds", async () => {
    const client = {
      status: "ready",
      connect: jest.fn(),
      disconnect: jest.fn(),
      eval: jest.fn().mockResolvedValue([6, 59_001, 1, 60_000]),
      ping: jest.fn(),
      quit: jest.fn(),
    };
    const storage = new RateLimitStorage(client);

    await expect(storage.increment("request-key", 60_000, 5, 60_000, "default")).resolves.toEqual({
      totalHits: 6,
      timeToExpire: 60,
      isBlocked: true,
      timeToBlockExpire: 60,
    });
    expect(client.eval).toHaveBeenCalledWith(
      expect.stringContaining("INCR"),
      2,
      `property-api:${process.env.NODE_ENV ?? "development"}:throttler:default:request-key`,
      `property-api:${process.env.NODE_ENV ?? "development"}:throttler:default:request-key:block`,
      60_000,
      5,
      60_000,
    );
  });

  test("rejects an invalid Redis response instead of allowing an unmetered request", async () => {
    const client = {
      status: "ready",
      connect: jest.fn(),
      disconnect: jest.fn(),
      eval: jest.fn().mockResolvedValue(null),
      ping: jest.fn(),
      quit: jest.fn(),
    };
    const storage = new RateLimitStorage(client);

    await expect(storage.increment("request-key", 60_000, 5, 60_000, "default")).rejects.toThrow(
      "Redis returned an invalid rate-limit record",
    );
  });
});
