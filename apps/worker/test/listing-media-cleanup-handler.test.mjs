import assert from "node:assert/strict";
import { test } from "node:test";

import { createListingMediaCleanupHandler } from "../src/listing-media-cleanup-handler.ts";

const listingId = "018f0000-0000-7000-8000-000000000001";
const imageId = "018f0000-0000-7000-8000-000000000002";
const event = {
  aggregateId: listingId,
  payload: { imageIds: [imageId], mode: "REMOVE_ALL" },
};
const secret = "x".repeat(32);

test("posts validated cleanup requests to the internal API with worker authentication", async () => {
  let requestUrl;
  let requestOptions;
  const handler = createListingMediaCleanupHandler({
    apiBaseUrl: "http://127.0.0.1:3001/api/v1/",
    workerSecret: secret,
    nodeEnv: "test",
    fetch: async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return new Response(null, { status: 204 });
    },
  });

  await handler(event);

  assert.equal(requestUrl, "http://127.0.0.1:3001/api/v1/internal/listing-media-cleanup");
  assert.equal(requestOptions.headers.Authorization, `Bearer ${secret}`);
  assert.deepEqual(JSON.parse(requestOptions.body), {
    listingId,
    imageIds: [imageId],
    mode: "REMOVE_ALL",
  });
});

test("rejects invalid payloads and non-success API responses for outbox retry", async () => {
  const fetch = async () => new Response(null, { status: 503 });
  const handler = createListingMediaCleanupHandler({
    apiBaseUrl: "https://api.example.test",
    workerSecret: secret,
    nodeEnv: "production",
    fetch,
  });

  await assert.rejects(handler({ ...event, payload: { ...event.payload, imageIds: [imageId, imageId] } }), {
    message: "Invalid listing media cleanup payload",
  });
  await assert.rejects(handler(event), /HTTP 503/);
});

test("allows plain HTTP only for loopback API URLs in development", async () => {
  const handler = createListingMediaCleanupHandler({
    apiBaseUrl: "http://192.168.1.20:3001",
    workerSecret: secret,
    nodeEnv: "development",
    fetch: async () => new Response(null, { status: 204 }),
  });

  await assert.rejects(handler(event), /API_BASE_URL is invalid/);
});
