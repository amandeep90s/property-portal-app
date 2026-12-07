import "reflect-metadata";
import { jest } from "@jest/globals";
import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
import { GetPublicAccessBlockCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { listingImageListResponseSchema } from "@repo/contracts";
import sharp from "sharp";
import {
  computePerceptualHash,
  ListingImagesService,
  MAX_LISTING_IMAGE_BYTES,
} from "@/listings/listing-images.service.js";
import { S3ObjectStorageService } from "@/infrastructure/storage/s3-object-storage.service.js";
import { PrismaListingImagesRepository } from "@/listings/repositories/prisma-listing-images.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const imageId = "018f0000-0000-7000-8000-000000000003";
const config = {
  get: (name) => ({
    LISTING_IMAGES_ENABLED: "true",
    LISTING_IMAGES_BUCKET: "test-bucket",
    LISTING_IMAGES_REGION: "ap-south-1",
  })[name],
};

test("normalizes valid images before saving them under server-generated keys", async () => {
  const image = await sharp({
    create: { width: 2500, height: 100, channels: 3, background: "#ffffff" },
  }).png().toBuffer();
  const storage = { put: jest.fn(), remove: jest.fn() };
  const repository = {
    add: jest.fn(async (_user, _listing, _image, save) => save()),
  };
  const service = new ListingImagesService(repository, storage, config);
  const result = await service.upload(userId, listingId, {
    buffer: image, size: image.length, mimetype: "image/png",
  });
  expect(result.id).toBeTruthy();
  expect(repository.add).toHaveBeenCalledWith(
    userId, listingId,
    expect.objectContaining({
      id: result.id,
      key: expect.stringMatching(/^listing-images\/.+\.jpg$/),
      width: 2048,
      perceptualHash: expect.stringMatching(/^[\da-f]{16}$/),
    }),
    expect.any(Function), expect.any(Function),
  );
  const [, , bytes, type] = storage.put.mock.calls[0];
  expect(type).toBe("image/jpeg");
  expect((await sharp(bytes).metadata()).format).toBe("jpeg");
});

test("computes stable 64-bit perceptual hashes from normalized image bytes", async () => {
  const image = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "#ffffff" },
  }).jpeg().toBuffer();
  const firstHash = await computePerceptualHash(image);
  expect(firstHash).toMatch(/^[\da-f]{16}$/);
  await expect(computePerceptualHash(image)).resolves.toBe(firstHash);
});

test("rejects oversized, mismatched and malformed images without saving", async () => {
  const repository = { add: jest.fn() };
  const storage = { put: jest.fn(), remove: jest.fn() };
  const service = new ListingImagesService(repository, storage, config);
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: "#fff" } }).png().toBuffer();
  for (const file of [
    undefined,
    { buffer: Buffer.alloc(MAX_LISTING_IMAGE_BYTES + 1), size: MAX_LISTING_IMAGE_BYTES + 1, mimetype: "image/png" },
    { buffer: png, size: png.length, mimetype: "image/jpeg" },
    { buffer: Buffer.from("not an image"), size: 12, mimetype: "image/png" },
    { buffer: png, size: png.length, mimetype: "application/pdf" },
  ]) {
    await expect(service.upload(userId, listingId, file)).rejects.toBeInstanceOf(BadRequestException);
  }
  expect(repository.add).not.toHaveBeenCalled();
  expect(storage.put).not.toHaveBeenCalled();
});

test("accepts a valid image at the 5 MiB limit", async () => {
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: "#fff" } }).png().toBuffer();
  const image = Buffer.concat([png, Buffer.alloc(MAX_LISTING_IMAGE_BYTES - png.length)]);
  const repository = { add: jest.fn(async (_user, _listing, _image, save) => save()) };
  const storage = { put: jest.fn(), remove: jest.fn() };
  const service = new ListingImagesService(repository, storage, config);
  await expect(service.upload(userId, listingId, {
    buffer: image, size: image.length, mimetype: "image/png",
  })).resolves.toEqual({ id: expect.any(String) });
});

test("returns signed image data without a separate storage-key field", async () => {
  const repository = {
    listPublic: jest.fn().mockResolvedValue([{
      id: imageId, sortOrder: 0, isCover: true, width: 100, height: 50,
      storageKey: "listing-images/private.jpg",
    }]),
  };
  const storage = { signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
  const service = new ListingImagesService(repository, storage, config);
  const response = await service.public("test-listing");
  expect(listingImageListResponseSchema.safeParse(response).success).toBe(true);
  expect(response.items[0]).not.toHaveProperty("storageKey");
  expect(storage.signedReadUrl).toHaveBeenCalledWith(
    { bucket: "test-bucket", region: "ap-south-1" }, "listing-images/private.jpg", "image/jpeg", "inline",
  );
  repository.listPublic.mockResolvedValueOnce([{ storageKey: "verification-documents/private" }]);
  await expect(service.public("test-listing")).rejects.toBeInstanceOf(ServiceUnavailableException);
});

test("reports failed object cleanup after deletion", async () => {
  const repository = { remove: jest.fn().mockResolvedValue("listing-images/private.jpg") };
  const storage = { remove: jest.fn().mockRejectedValue(new Error("storage unavailable")) };
  const service = new ListingImagesService(repository, storage, config);
  await expect(service.remove(userId, listingId, imageId)).rejects.toBeInstanceOf(ServiceUnavailableException);
});

test("stores encrypted objects only after verifying public-access blocking", async () => {
  const send = jest.spyOn(S3Client.prototype, "send")
    .mockResolvedValueOnce({
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true, IgnorePublicAcls: true, BlockPublicPolicy: true, RestrictPublicBuckets: true,
      },
    })
    .mockResolvedValueOnce({});
  const storage = new S3ObjectStorageService();
  try {
    await storage.put({ bucket: "test-bucket", region: "ap-south-1" }, "listing-images/example.jpg", Buffer.from("data"), "image/jpeg", "inline");
    expect(send.mock.calls[0][0]).toBeInstanceOf(GetPublicAccessBlockCommand);
    expect(send.mock.calls[1][0]).toBeInstanceOf(PutObjectCommand);
    expect(send.mock.calls[1][0].input).toMatchObject({
      Bucket: "test-bucket", ServerSideEncryption: "AES256", ContentDisposition: "inline",
    });
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("refuses uploads when public-access blocking is incomplete", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({
    PublicAccessBlockConfiguration: { BlockPublicAcls: true },
  });
  const storage = new S3ObjectStorageService();
  try {
    await expect(storage.put(
      { bucket: "test-bucket", region: "ap-south-1" }, "listing-images/example.jpg", Buffer.from("data"), "image/jpeg",
    )).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("refuses image writes for inactive accounts, non-sellers and other users' drafts", async () => {
  const cases = [
    { rows: [[], [], []], code: "SESSION_INVALID" },
    {
      rows: [[{ status: "ACTIVE", emailVerifiedAt: new Date() }], [{ role: "CUSTOMER" }], []],
      code: "CAPABILITY_REQUIRED",
    },
    {
      rows: [[{ status: "ACTIVE", emailVerifiedAt: new Date() }], [{ role: "OWNER" }], []],
      code: "NOT_FOUND",
    },
  ];
  for (const example of cases) {
    const query = jest.fn();
    for (const rows of example.rows) query.mockResolvedValueOnce(rows);
    const tx = { $queryRaw: query };
    const repository = new PrismaListingImagesRepository({
      client: { $transaction: (callback) => callback(tx) },
    });
    const save = jest.fn();
    await expect(repository.add(userId, listingId, {
      id: imageId, key: "listing-images/example.jpg", width: 10, height: 10,
    }, save, jest.fn())).rejects.toMatchObject({ code: example.code });
    expect(save).not.toHaveBeenCalled();
  }
});

test("enforces the listing image limit before writing to S3", async () => {
  const query = jest.fn()
    .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: new Date() }])
    .mockResolvedValueOnce([{ role: "OWNER" }])
    .mockResolvedValueOnce([{ id: listingId }]);
  const tx = {
    $queryRaw: query,
    listingImage: { findMany: jest.fn().mockResolvedValue(Array.from({ length: 20 }, (_, sortOrder) => ({ sortOrder, isCover: sortOrder === 0 }))) },
  };
  const repository = new PrismaListingImagesRepository({
    client: { $transaction: (callback) => callback(tx) },
  });
  const save = jest.fn();
  await expect(repository.add(userId, listingId, {
    id: imageId, key: "listing-images/example.jpg", width: 10, height: 10,
  }, save, jest.fn())).rejects.toMatchObject({ code: "CONFLICT" });
  expect(save).not.toHaveBeenCalled();
});
