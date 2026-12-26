import { LISTING_MEDIA_CLEANUP_MODES, type ListingMediaCleanupMode } from "@repo/db";

import type { OutboxEventHandlers } from "./outbox.ts";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CleanupPayload {
  imageIds: string[];
  mode: ListingMediaCleanupMode;
}

interface CleanupHandlerOptions {
  apiBaseUrl?: string;
  workerSecret?: string;
  nodeEnv?: string;
  fetch?: typeof globalThis.fetch;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isImageId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function isImageIdArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isImageId);
}

function isCleanupMode(value: unknown): value is ListingMediaCleanupMode {
  return typeof value === "string" && LISTING_MEDIA_CLEANUP_MODES.some((mode) => mode === value);
}

function parsePayload(payload: unknown): CleanupPayload {
  if (!isRecord(payload)) {
    throw new Error("Invalid listing media cleanup payload");
  }
  if (
    !isImageIdArray(payload.imageIds) ||
    payload.imageIds.length < 1 ||
    payload.imageIds.length > 20 ||
    new Set(payload.imageIds).size !== payload.imageIds.length ||
    !isCleanupMode(payload.mode)
  ) {
    throw new Error("Invalid listing media cleanup payload");
  }
  return { imageIds: payload.imageIds, mode: payload.mode };
}

function cleanupEndpoint(raw: string, nodeEnv: string): string {
  const base = new URL(raw);
  const path = base.pathname.replace(/\/+$/, "");
  const localHttpAllowed =
    nodeEnv === "development" || nodeEnv === "test"
      ? ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)
      : false;
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    (path !== "" && path !== "/api/v1") ||
    (base.protocol !== "https:" && !(base.protocol === "http:" && localHttpAllowed))
  ) {
    throw new Error("API_BASE_URL is invalid for worker media cleanup");
  }
  return `${base.origin}/api/v1/internal/listing-media-cleanup`;
}

export function createListingMediaCleanupHandler(options: CleanupHandlerOptions = {}): OutboxEventHandlers[string] {
  return async (event) => {
    const { imageIds, mode } = parsePayload(event.payload);
    if (!UUID_PATTERN.test(event.aggregateId)) throw new Error("Invalid listing media cleanup aggregate");

    const apiBaseUrl = options.apiBaseUrl ?? process.env.API_BASE_URL ?? "";
    const workerSecret = options.workerSecret ?? process.env.WORKER_API_SECRET ?? "";
    const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV ?? "development";
    if (!apiBaseUrl || Buffer.byteLength(workerSecret, "utf8") < 32) {
      throw new Error("Worker media cleanup API configuration is incomplete");
    }

    const response = await (options.fetch ?? globalThis.fetch)(cleanupEndpoint(apiBaseUrl, nodeEnv), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${workerSecret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ listingId: event.aggregateId, imageIds, mode }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`Listing media cleanup API returned HTTP ${response.status}`);
    }
  };
}
