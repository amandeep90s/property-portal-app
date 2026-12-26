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
  OBJECT_STORAGE_BUCKET: r2Location.bucket,
  OBJECT_STORAGE_REGION: r2Location.region,
  OBJECT_STORAGE_ENDPOINT: r2Location.endpoint,
  OBJECT_STORAGE_ACCESS_KEY_ID: r2Location.accessKeyId,
  OBJECT_STORAGE_SECRET_ACCESS_KEY: r2Location.secretAccessKey,
};
const config = { get: (name) => values[name] };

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
  const service = new ListingImagesService(repository, storage, config);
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
      key: expect.stringMatching(/^listing-images\/.+\.jpg$/),
      width: 2048,
      perceptualHash: expect.stringMatching(/^[\da-f]{16}$/),
    }),
    expect.any(Function),
    expect.any(Function),
  );
  const [, key, bytes, type] = storage.put.mock.calls[0];
  expect(key).toMatch(/^listing-images\/.+\.jpg$/);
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
  const service = new ListingImagesService(repository, storage, config);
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
  const service = new ListingImagesService(repository, storage, config);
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
  const disabled = new ListingImagesService(repository, storage, {
    get: (name) => ({ LISTING_IMAGES_ENABLED: "false" })[name],
  });
  await expect(
    disabled.upload(userId, listingId, {
      buffer: Buffer.from("data"),
      size: 4,
      mimetype: "image/png",
    }),
  ).rejects.toBeInstanceOf(ServiceUnavailableException);

  for (const overrides of [
    { OBJECT_STORAGE_ENDPOINT: "" },
    { OBJECT_STORAGE_ACCESS_KEY_ID: "" },
    { OBJECT_STORAGE_SECRET_ACCESS_KEY: "  " },
    { OBJECT_STORAGE_BUCKET: "" },
    { OBJECT_STORAGE_REGION: "" },
    { OBJECT_STORAGE_REGION: "us-east-1" },
    { OBJECT_STORAGE_ENDPOINT: "http://account123.r2.cloudflarestorage.com" },
    { OBJECT_STORAGE_ENDPOINT: "not-a-url" },
    { OBJECT_STORAGE_ENDPOINT: "https://account123.r2.cloudflarestorage.com/path" },
    { OBJECT_STORAGE_ENDPOINT: "https://user:pass@account123.r2.cloudflarestorage.com" },
  ]) {
    const service = new ListingImagesService(repository, storage, {
      get: (name) => ({ ...values, ...overrides })[name],
    });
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

test("returns signed image data without a separate storage-key field", async () => {
  const repository = {
    listPublic: jest.fn().mockResolvedValue([
      {
        id: imageId,
        sortOrder: 0,
        isCover: true,
        width: 100,
        height: 50,
        storageKey: "listing-images/private.jpg",
      },
    ]),
  };
  const storage = { signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
  const service = new ListingImagesService(repository, storage, config);
  const response = await service.public("test-listing");
  expect(listingImageListResponseSchema.safeParse(response).success).toBe(true);
  expect(response.items[0]).not.toHaveProperty("storageKey");
  expect(storage.signedReadUrl).toHaveBeenCalledWith(r2Location, "listing-images/private.jpg", "image/jpeg", "inline");
  repository.listPublic.mockResolvedValueOnce([{ storageKey: "verification-documents/private" }]);
  await expect(service.public("test-listing")).rejects.toBeInstanceOf(ServiceUnavailableException);
});

test("reports failed object cleanup after deletion", async () => {
  const repository = { remove: jest.fn().mockResolvedValue("listing-images/private.jpg") };
  const storage = { remove: jest.fn().mockRejectedValue(new Error("storage unavailable")) };
  const service = new ListingImagesService(repository, storage, config);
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
    bucket: process.env.OBJECT_STORAGE_BUCKET ?? "",
    region: process.env.OBJECT_STORAGE_REGION ?? "",
    endpoint: process.env.OBJECT_STORAGE_ENDPOINT ?? "",
    accessKeyId: process.env.OBJECT_STORAGE_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.OBJECT_STORAGE_SECRET_ACCESS_KEY ?? "",
  });
  if (!/dev/i.test(location.bucket)) {
    throw new Error("OBJECT_STORAGE_BUCKET must be a dedicated development bucket for live R2 smoke tests");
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
