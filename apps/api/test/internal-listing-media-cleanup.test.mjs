import "reflect-metadata";

import { jest } from "@jest/globals";
import { ConfigService } from "@nestjs/config";
import { Test } from "@nestjs/testing";
import request from "supertest";

import { WorkerApiKeyGuard } from "@/auth/worker-api-key.guard.js";
import { InternalListingMediaCleanupController } from "@/listings/internal-listing-media-cleanup.controller.js";
import { ListingImagesService } from "@/listings/listing-images.service.js";

const listingId = "018f0000-0000-7000-8000-000000000001";
const imageId = "018f0000-0000-7000-8000-000000000002";
const secret = "x".repeat(32);

describe("internal listing media cleanup endpoint", () => {
  let app;
  let images;

  beforeEach(async () => {
    images = { processCleanupRequest: jest.fn().mockResolvedValue(undefined) };
    const module = await Test.createTestingModule({
      controllers: [InternalListingMediaCleanupController],
      providers: [
        WorkerApiKeyGuard,
        { provide: ConfigService, useValue: { get: (key) => (key === "WORKER_API_SECRET" ? secret : undefined) } },
        { provide: ListingImagesService, useValue: images },
      ],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => app.close());

  test("requires the shared worker secret and validates cleanup requests", async () => {
    const endpoint = "/internal/listing-media-cleanup";
    const body = { listingId, imageIds: [imageId], mode: "REMOVE_ALL" };

    await request(app.getHttpServer()).post(endpoint).send(body).expect(401);
    await request(app.getHttpServer()).post(endpoint).set("Authorization", "Bearer incorrect").send(body).expect(401);
    await request(app.getHttpServer())
      .post(endpoint)
      .set("Authorization", `Bearer ${secret}`)
      .send({ ...body, imageIds: [imageId, imageId] })
      .expect(400);
    await request(app.getHttpServer()).post(endpoint).set("Authorization", `Bearer ${secret}`).send(body).expect(204);

    expect(images.processCleanupRequest).toHaveBeenCalledWith(listingId, [imageId], "REMOVE_ALL");
  });
});
