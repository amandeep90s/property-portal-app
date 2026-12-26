import "reflect-metadata";

import { randomUUID } from "node:crypto";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { jest } from "@jest/globals";
import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
import sharp from "sharp";

import { listingImageListResponseSchema } from "@repo/contracts";
import {
  S3ObjectStorageService,
  validateS3StorageLocation,
} from "@/infrastructure/storage/s3-object-storage.service.js";
import {
  computePerceptualHash,
  ListingImagesService,
  MAX_LISTING_IMAGE_BYTES,
} from "@/listings/listing-images.service.js";
import { PrismaListingImagesRepository } from "@/listings/repositories/prisma-listing-images.repository.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const listingId = "018f0000-0000-7000-8000-000000000002";
const imageId = "018f0000-0000-7000-8000-000000000003";
const r2Location = {
  bucket: "property-portal-listing-images-dev",
  region: "auto",
  endpoint: "https://account123.r2.cloudflarestorage.com",
  accessKeyId: "test-access-key",
  secretAccessKey: "test-secret-key",
};
const values = {
  LISTING_IMAGES_ENABLED: "true",
  PRIVATE_LISTING_UPLOADS_BUCKET: r2Location.bucket,
  R2_REGION: r2Location.region,
  R2_ENDPOINT: r2Location.endpoint,
  PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID: r2Location.accessKeyId,
  PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY: r2Location.secretAccessKey,
};
const config = { get: (name) => values[name] };
const publicMedia = {
  url: jest.fn((key) => `https://media.example.test/${key}`),
  copyFrom: jest.fn().mockResolvedValue("https://media.example.test/image.jpg"),
  remove: jest.fn(),
  removeMany: jest.fn(),
};

test("normalizes valid images before saving them under server-generated keys", async () => {
  const image = await sharp({
    create: { width: 2500, height: 100, channels: 3, background: "#ffffff" },
  })
    .png()
    .toBuffer();
  const storage = { put: jest.fn(), remove: jest.fn() };
  const repository = {
    add: jest.fn(async (_user, _listing, _image, save) => save()),
  };
  const service = new ListingImagesService(repository, storage, config, publicMedia);
  const result = await service.upload(userId, listingId, {
    buffer: image,
    size: image.length,
    mimetype: "image/png",
  });
  expect(result.id).toBeTruthy();
  expect(repository.add).toHaveBeenCalledWith(
    userId,
    listingId,
    expect.objectContaining({
      id: result.id,
      key: `listing-images/${result.id}.jpg`,
      width: 2048,
      perceptualHash: expect.stringMatching(/^[\da-f]{16}$/),
    }),
    expect.any(Function),
    expect.any(Function),
  );
  const [, key, bytes, type] = storage.put.mock.calls[0];
  expect(key).toBe(`listing-images/${result.id}.jpg`);
  expect(type).toBe("image/jpeg");
  expect((await sharp(bytes).metadata()).format).toBe("jpeg");
});

test("computes stable 64-bit perceptual hashes from normalized image bytes", async () => {
  const image = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "#ffffff" },
  })
    .jpeg()
    .toBuffer();
  const firstHash = await computePerceptualHash(image);
  expect(firstHash).toMatch(/^[\da-f]{16}$/);
  await expect(computePerceptualHash(image)).resolves.toBe(firstHash);
});

test("rejects oversized, mismatched and malformed images without saving", async () => {
  const repository = { add: jest.fn() };
  const storage = { put: jest.fn(), remove: jest.fn() };
  const service = new ListingImagesService(repository, storage, config, publicMedia);
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: "#fff" } })
    .png()
    .toBuffer();
  for (const file of [
    undefined,
    {
      buffer: Buffer.alloc(MAX_LISTING_IMAGE_BYTES + 1),
      size: MAX_LISTING_IMAGE_BYTES + 1,
      mimetype: "image/png",
    },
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
  const png = await sharp({ create: { width: 1, height: 1, channels: 3, background: "#fff" } })
    .png()
    .toBuffer();
  const image = Buffer.concat([png, Buffer.alloc(MAX_LISTING_IMAGE_BYTES - png.length)]);
  const repository = { add: jest.fn(async (_user, _listing, _image, save) => save()) };
  const storage = { put: jest.fn(), remove: jest.fn() };
  const service = new ListingImagesService(repository, storage, config, publicMedia);
  await expect(
    service.upload(userId, listingId, {
      buffer: image,
      size: image.length,
      mimetype: "image/png",
    }),
  ).resolves.toEqual({ id: expect.any(String) });
});

test("requires valid R2 storage configuration only when listing images are enabled", async () => {
  const repository = { add: jest.fn() };
  const storage = { put: jest.fn(), remove: jest.fn() };
  const disabled = new ListingImagesService(
    repository,
    storage,
    { get: (name) => ({ LISTING_IMAGES_ENABLED: "false" })[name] },
    publicMedia,
  );
  await expect(
    disabled.upload(userId, listingId, {
      buffer: Buffer.from("data"),
      size: 4,
      mimetype: "image/png",
    }),
  ).rejects.toBeInstanceOf(ServiceUnavailableException);

  for (const overrides of [
    { R2_ENDPOINT: "" },
    { PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID: "" },
    { PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY: "  " },
    { PRIVATE_LISTING_UPLOADS_BUCKET: "" },
    { R2_REGION: "" },
    { R2_REGION: "us-east-1" },
    { R2_ENDPOINT: "http://account123.r2.cloudflarestorage.com" },
    { R2_ENDPOINT: "not-a-url" },
    { R2_ENDPOINT: "https://account123.r2.cloudflarestorage.com/path" },
    { R2_ENDPOINT: "https://user:pass@account123.r2.cloudflarestorage.com" },
  ]) {
    const service = new ListingImagesService(
      repository,
      storage,
      { get: (name) => ({ ...values, ...overrides })[name] },
      publicMedia,
    );
    await expect(
      service.upload(userId, listingId, {
        buffer: Buffer.from("data"),
        size: 4,
        mimetype: "image/png",
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  }
  expect(repository.add).not.toHaveBeenCalled();
  expect(storage.put).not.toHaveBeenCalled();
});

test("returns immutable CDN image URLs for eligible public listings", async () => {
  const repository = {
    listPublic: jest.fn().mockResolvedValue([
      {
        id: imageId,
        sortOrder: 0,
        isCover: true,
        width: 100,
        height: 50,
        storageKey: `listing-images/${imageId}.jpg`,
      },
    ]),
  };
  const storage = { signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
  const service = new ListingImagesService(repository, storage, config, publicMedia);
  const response = await service.public("test-listing");
  expect(listingImageListResponseSchema.safeParse(response).success).toBe(true);
  expect(response.items[0]).not.toHaveProperty("storageKey");
  expect(response.items[0]).toMatchObject({
    url: `https://media.example.test/published-listing-images/${imageId}.jpg`,
    expiresInSeconds: null,
  });
  expect(storage.signedReadUrl).not.toHaveBeenCalled();
  repository.listPublic.mockResolvedValueOnce([{ storageKey: "verification-documents/private" }]);
  await expect(service.public("test-listing")).rejects.toBeInstanceOf(ServiceUnavailableException);
});

test("promotes private listing photos to opaque immutable public-media keys", async () => {
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
  };
  const media = { ...publicMedia, copyFrom: jest.fn().mockResolvedValue("https://media.example.test/image.jpg") };
  const service = new ListingImagesService(repository, {}, config, media);
  await service.promoteListingImages(listingId);
  expect(media.copyFrom).toHaveBeenCalledWith(
    r2Location,
    `listing-images/${imageId}.jpg`,
    `published-listing-images/${imageId}.jpg`,
    "image/jpeg",
  );
});

test("removes private originals after publication", async () => {
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
  };
  const storage = { remove: jest.fn().mockResolvedValue(undefined) };
  const service = new ListingImagesService(repository, storage, config, publicMedia);

  await service.removePrivateListingImages(listingId);

  expect(storage.remove).toHaveBeenCalledWith(r2Location, `listing-images/${imageId}.jpg`);
});

test("restores a public listing image to private storage before removing the public copy", async () => {
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
  };
  const media = {
    ...publicMedia,
    copyToPrivate: jest.fn().mockResolvedValue(undefined),
    removeMany: jest.fn().mockResolvedValue(undefined),
  };
  const storage = { exists: jest.fn().mockResolvedValue(false) };
  const service = new ListingImagesService(repository, storage, config, media);

  await service.restoreListingImages(listingId);

  expect(media.copyToPrivate).toHaveBeenCalledWith(
    `published-listing-images/${imageId}.jpg`,
    r2Location,
    `listing-images/${imageId}.jpg`,
    "image/jpeg",
  );
  expect(media.removeMany).toHaveBeenCalledWith([`published-listing-images/${imageId}.jpg`]);
});

test("queues failed private cleanup for durable worker retry", async () => {
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
    scheduleMediaCleanup: jest.fn().mockResolvedValue(undefined),
  };
  const storage = { remove: jest.fn().mockRejectedValue(new Error("storage unavailable")) };
  const service = new ListingImagesService(repository, storage, config, publicMedia);

  await expect(service.removePrivateListingImages(listingId)).rejects.toBeInstanceOf(ServiceUnavailableException);

  expect(repository.scheduleMediaCleanup).toHaveBeenCalledWith(listingId, [imageId], "REMOVE_PRIVATE");
});

test("restore retries skip private copies already created before a failed public purge", async () => {
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
    scheduleMediaCleanup: jest.fn().mockResolvedValue(undefined),
  };
  const storage = { exists: jest.fn().mockResolvedValue(true) };
  const media = {
    ...publicMedia,
    copyToPrivate: jest.fn(),
    removeMany: jest.fn().mockRejectedValue(new Error("cache purge unavailable")),
  };
  const service = new ListingImagesService(repository, storage, config, media);

  await expect(service.restoreListingImages(listingId)).rejects.toBeInstanceOf(ServiceUnavailableException);

  expect(media.copyToPrivate).not.toHaveBeenCalled();
  expect(repository.scheduleMediaCleanup).toHaveBeenCalledWith(listingId, [imageId], "RESTORE_PRIVATE");
});

test("ignores stale private cleanup after the listing has been paused", async () => {
  const repository = { shouldProcessMediaCleanup: jest.fn().mockResolvedValue(false) };
  const storage = { remove: jest.fn() };
  const service = new ListingImagesService(repository, storage, config, publicMedia);

  await service.processCleanupRequest(listingId, [imageId], "REMOVE_PRIVATE");

  expect(repository.shouldProcessMediaCleanup).toHaveBeenCalledWith(listingId, "REMOVE_PRIVATE");
  expect(storage.remove).not.toHaveBeenCalled();
});

test("clears expired listing images and both storage copies before re-upload", async () => {
  const repository = {
    clearForReupload: jest.fn().mockResolvedValue([{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }]),
  };
  const storage = { remove: jest.fn().mockResolvedValue(undefined) };
  const media = { ...publicMedia, removeMany: jest.fn().mockResolvedValue(undefined) };
  const service = new ListingImagesService(repository, storage, config, media);

  await service.resetForReupload(userId, listingId);

  expect(repository.clearForReupload).toHaveBeenCalledWith(userId, listingId);
  expect(media.removeMany).toHaveBeenCalledWith([`published-listing-images/${imageId}.jpg`]);
  expect(storage.remove).toHaveBeenCalledWith(r2Location, `listing-images/${imageId}.jpg`);
});

test("removes partial public-media copies when promotion fails", async () => {
  const otherImageId = "018f0000-0000-7000-8000-000000000004";
  const repository = {
    listForPublicMedia: jest.fn().mockResolvedValue([
      { id: imageId, storageKey: `listing-images/${imageId}.jpg` },
      { id: otherImageId, storageKey: `listing-images/${otherImageId}.jpg` },
    ]),
  };
  const media = {
    ...publicMedia,
    copyFrom: jest
      .fn()
      .mockResolvedValueOnce("https://media.example.test/first.jpg")
      .mockRejectedValueOnce(new ServiceUnavailableException()),
    removeMany: jest.fn(),
  };
  const service = new ListingImagesService(repository, {}, config, media);
  await expect(service.promoteListingImages(listingId)).rejects.toBeInstanceOf(ServiceUnavailableException);
  expect(media.removeMany).toHaveBeenCalledWith([
    `published-listing-images/${imageId}.jpg`,
    `published-listing-images/${otherImageId}.jpg`,
  ]);
});

test("reports failed object cleanup after deletion", async () => {
  const repository = { remove: jest.fn().mockResolvedValue("listing-images/private.jpg") };
  const storage = { remove: jest.fn().mockRejectedValue(new Error("storage unavailable")) };
  const service = new ListingImagesService(repository, storage, config, publicMedia);
  await expect(service.remove(userId, listingId, imageId)).rejects.toBeInstanceOf(ServiceUnavailableException);
});

test("writes and deletes objects through the configured R2 endpoint without public-access-block calls", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({});
  const storage = new S3ObjectStorageService();
  try {
    await storage.put(r2Location, "listing-images/example.jpg", Buffer.from("data"), "image/jpeg", "inline");
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    expect(send.mock.calls[0][0].input).toMatchObject({
      Bucket: r2Location.bucket,
      Key: "listing-images/example.jpg",
      ContentType: "image/jpeg",
      ContentDisposition: "inline",
      CacheControl: "private, no-store",
    });
    expect(send.mock.calls[0][0].input).not.toHaveProperty("ServerSideEncryption");
    expect(send.mock.calls[0][0].input).not.toHaveProperty("ACL");
    const client = send.mock.contexts[0];
    expect(await client.config.region()).toBe("auto");
    expect(await client.config.endpoint()).toMatchObject({
      hostname: "account123.r2.cloudflarestorage.com",
      protocol: "https:",
    });
    expect(await client.config.credentials()).toMatchObject({
      accessKeyId: "test-access-key",
      secretAccessKey: "test-secret-key",
    });

    await storage.remove(r2Location, "listing-images/example.jpg");
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls[1][0]).toBeInstanceOf(DeleteObjectCommand);
    expect(send.mock.calls[1][0].input).toEqual({
      Bucket: r2Location.bucket,
      Key: "listing-images/example.jpg",
    });
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("generates 60-second signed GET URLs against R2 without network validation calls", async () => {
  const send = jest.spyOn(S3Client.prototype, "send");
  const storage = new S3ObjectStorageService();
  try {
    const url = await storage.signedReadUrl(r2Location, "listing-images/example.jpg", "image/jpeg", "inline");
    expect(send).not.toHaveBeenCalled();
    const parsed = new URL(url);
    expect(parsed.protocol).toBe("https:");
    expect(parsed.hostname).toBe("property-portal-listing-images-dev.account123.r2.cloudflarestorage.com");
    expect(parsed.pathname).toBe("/listing-images/example.jpg");
    expect(parsed.searchParams.get("X-Amz-Expires")).toBe("60");
    expect(parsed.searchParams.get("X-Amz-Credential")).toMatch(/^test-access-key\/\d{8}\/auto\/s3\/aws4_request$/);
    expect(parsed.searchParams.get("response-content-type")).toBe("image/jpeg");
    expect(parsed.searchParams.get("response-content-disposition")).toBe("inline");
    expect(parsed.searchParams.get("response-cache-control")).toBe("private, no-store");
    expect(parsed.searchParams.get("x-amz-checksum-mode")).toBeNull();
    expect(url).not.toContain("test-secret-key");
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("rejects malformed or missing R2 storage locations before sending requests", async () => {
  const send = jest.spyOn(S3Client.prototype, "send");
  const storage = new S3ObjectStorageService();
  try {
    for (const location of [
      { ...r2Location, bucket: "" },
      { ...r2Location, region: "" },
      { ...r2Location, region: "us-east-1" },
      { ...r2Location, endpoint: "http://account123.r2.cloudflarestorage.com" },
      { ...r2Location, endpoint: "not-a-url" },
      { ...r2Location, accessKeyId: " " },
      { ...r2Location, secretAccessKey: "" },
      { ...r2Location, endpoint: "https://user:pass@account123.r2.cloudflarestorage.com" },
    ]) {
      await expect(
        storage.put(location, "listing-images/example.jpg", Buffer.from("data"), "image/jpeg"),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
    }
    await expect(
      storage.remove(
        { ...r2Location, endpoint: "https://account123.r2.cloudflarestorage.com/path" },
        "listing-images/example.jpg",
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(send).not.toHaveBeenCalled();
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("fails safely on R2 connectivity errors without exposing credentials", async () => {
  const send = jest
    .spyOn(S3Client.prototype, "send")
    .mockRejectedValue(new Error("connect failed test-access-key test-secret-key"));
  const storage = new S3ObjectStorageService();
  try {
    for (const operation of [
      () => storage.put(r2Location, "listing-images/example.jpg", Buffer.from("data"), "image/jpeg"),
      () => storage.remove(r2Location, "listing-images/example.jpg"),
    ]) {
      const error = await operation().catch((failure) => failure);
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      expect(error.message).toBe("Object storage is unavailable");
      expect(error.message).not.toContain("test-access-key");
      expect(error.message).not.toContain("test-secret-key");
    }
    expect(send).toHaveBeenCalledTimes(2);
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

const liveR2Test = process.env.LISTING_IMAGES_R2_SMOKE_TEST === "true" ? test : test.skip;

liveR2Test("smoke uploads, reads and deletes an object in a dedicated development R2 bucket", async () => {
  const location = validateS3StorageLocation({
    bucket: process.env.PRIVATE_LISTING_UPLOADS_BUCKET ?? "",
    region: process.env.R2_REGION ?? "",
    endpoint: process.env.R2_ENDPOINT ?? "",
    accessKeyId: process.env.PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY ?? "",
  });
  if (!/dev/i.test(location.bucket)) {
    throw new Error("PRIVATE_LISTING_UPLOADS_BUCKET must be a dedicated development bucket for live R2 smoke tests");
  }
  const storage = new S3ObjectStorageService();
  const key = `listing-images/smoke-${randomUUID()}.jpg`;
  const image = await sharp({
    create: { width: 16, height: 16, channels: 3, background: "#ffffff" },
  })
    .jpeg()
    .toBuffer();
  try {
    await storage.put(location, key, image, "image/jpeg", "inline");
    const url = await storage.signedReadUrl(location, key, "image/jpeg", "inline");
    expect(url).not.toContain(location.secretAccessKey);
    expect(new URL(url).searchParams.get("X-Amz-Expires")).toBe("60");
    const response = await fetch(url);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.headers.get("content-disposition")).toBe("inline");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(image);
    await storage.remove(location, key);
    const afterDelete = await fetch(url);
    expect(afterDelete.status).toBe(404);
  } finally {
    await storage.remove(location, key).catch(() => undefined);
    storage.onModuleDestroy();
  }
});

test("clears saved image references when an expired draft is renewed for new photos", async () => {
  const query = jest
    .fn()
    .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: new Date() }])
    .mockResolvedValueOnce([{ role: "OWNER" }])
    .mockResolvedValueOnce([{ id: listingId }]);
  const images = [{ id: imageId, storageKey: `listing-images/${imageId}.jpg` }];
  const tx = {
    $queryRaw: query,
    listingImage: {
      findMany: jest.fn().mockResolvedValue(images),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $executeRaw: jest.fn(),
    auditLog: { create: jest.fn() },
  };
  const repository = new PrismaListingImagesRepository({
    client: { $transaction: (callback) => callback(tx) },
  });

  await expect(repository.clearForReupload(userId, listingId)).resolves.toEqual(images);
  expect(tx.listingImage.deleteMany).toHaveBeenCalledWith({ where: { listingId } });
  expect(tx.auditLog.create).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        action: "LISTING_IMAGES_CLEARED_FOR_REUPLOAD",
        entityId: listingId,
        metadata: { imageCount: 1 },
      }),
    }),
  );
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
    await expect(
      repository.add(
        userId,
        listingId,
        {
          id: imageId,
          key: "listing-images/example.jpg",
          width: 10,
          height: 10,
        },
        save,
        jest.fn(),
      ),
    ).rejects.toMatchObject({ code: example.code });
    expect(save).not.toHaveBeenCalled();
  }
});

test("enforces the listing image limit before writing to R2", async () => {
  const query = jest
    .fn()
    .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: new Date() }])
    .mockResolvedValueOnce([{ role: "OWNER" }])
    .mockResolvedValueOnce([{ id: listingId }]);
  const tx = {
    $queryRaw: query,
    listingImage: {
      findMany: jest
        .fn()
        .mockResolvedValue(Array.from({ length: 20 }, (_, sortOrder) => ({ sortOrder, isCover: sortOrder === 0 }))),
    },
  };
  const repository = new PrismaListingImagesRepository({
    client: { $transaction: (callback) => callback(tx) },
  });
  const save = jest.fn();
  await expect(
    repository.add(
      userId,
      listingId,
      {
        id: imageId,
        key: "listing-images/example.jpg",
        width: 10,
        height: 10,
      },
      save,
      jest.fn(),
    ),
  ).rejects.toMatchObject({ code: "CONFLICT" });
  expect(save).not.toHaveBeenCalled();
});

test("removes a saved R2 object when the database write fails and reports cleanup failures", async () => {
  const query = jest
    .fn()
    .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: new Date() }])
    .mockResolvedValueOnce([{ role: "OWNER" }])
    .mockResolvedValueOnce([{ id: listingId }]);
  const saveError = new Error("storage write failed");
  const cleanup = jest.fn().mockResolvedValue(undefined);
  const tx = {
    $queryRaw: query,
    listingImage: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockRejectedValue(new Error("database write failed")),
    },
    $executeRaw: jest.fn(),
    auditLog: { create: jest.fn() },
  };
  const repository = new PrismaListingImagesRepository({
    client: { $transaction: (callback) => callback(tx) },
  });
  await expect(
    repository.add(
      userId,
      listingId,
      {
        id: imageId,
        key: "listing-images/example.jpg",
        width: 10,
        height: 10,
      },
      () => Promise.reject(saveError),
      cleanup,
    ),
  ).rejects.toBe(saveError);
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(tx.auditLog.create).not.toHaveBeenCalled();
  expect(tx.$executeRaw).not.toHaveBeenCalled();

  const failingCleanup = jest.fn().mockRejectedValue(new Error("cleanup failed"));
  query
    .mockResolvedValueOnce([{ status: "ACTIVE", emailVerifiedAt: new Date() }])
    .mockResolvedValueOnce([{ role: "OWNER" }])
    .mockResolvedValueOnce([{ id: listingId }]);
  await expect(
    repository.add(
      userId,
      listingId,
      {
        id: imageId,
        key: "listing-images/example.jpg",
        width: 10,
        height: 10,
      },
      () => Promise.reject(saveError),
      failingCleanup,
    ),
  ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  expect(failingCleanup).toHaveBeenCalledTimes(1);
});
