import "reflect-metadata";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { jest } from "@jest/globals";
import { ServiceUnavailableException } from "@nestjs/common";

import { PublicMediaService } from "@/infrastructure/storage/public-media.service.js";
import { S3ObjectStorageService } from "@/infrastructure/storage/s3-object-storage.service.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const imageId = "018f0000-0000-7000-8000-000000000002";
const key = `profile-avatars/${userId}/${imageId}.jpg`;
const settings = {
  PUBLIC_MEDIA_BUCKET: "public-media-test",
  PUBLIC_MEDIA_BASE_URL: "https://media.example.test",
  PUBLIC_MEDIA_ACCESS_KEY_ID: "public-key",
  PUBLIC_MEDIA_SECRET_ACCESS_KEY: "public-secret",
  PUBLIC_MEDIA_CLOUDFLARE_ZONE_ID: "0123456789abcdef0123456789abcdef",
  PUBLIC_MEDIA_CLOUDFLARE_API_TOKEN: "purge-token",
  PRIVATE_LISTING_UPLOADS_BUCKET: "private-listings-test",
  PRIVATE_EVIDENCE_BUCKET: "private-evidence-test",
  R2_REGION: "auto",
  R2_ENDPOINT: "https://account.r2.cloudflarestorage.com",
};
const config = { get: (name) => settings[name] };

test("builds public URLs only for supported opaque media keys", () => {
  const media = new PublicMediaService(config, {});
  expect(media.url(key)).toBe(`https://media.example.test/${key}`);
  expect(() => media.url("verification-documents/private.pdf")).toThrow(ServiceUnavailableException);
});

test("writes public objects with immutable cache headers", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({});
  const storage = new S3ObjectStorageService();
  const media = new PublicMediaService(config, storage);
  try {
    await media.put(key, Buffer.from("image"), "image/jpeg");
    expect(send.mock.calls[0][0]).toBeInstanceOf(PutObjectCommand);
    expect(send.mock.calls[0][0].input).toMatchObject({
      Bucket: settings.PUBLIC_MEDIA_BUCKET,
      Key: key,
      CacheControl: "public, max-age=31536000, immutable",
      ContentType: "image/jpeg",
    });
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("copies published listing images back to the private bucket for moderation or pause", async () => {
  const publicKey = `published-listing-images/${imageId}.jpg`;
  const privateKey = `listing-images/${imageId}.jpg`;
  const privateLocation = {
    bucket: settings.PRIVATE_LISTING_UPLOADS_BUCKET,
    region: settings.R2_REGION,
    endpoint: settings.R2_ENDPOINT,
    accessKeyId: "private-key",
    secretAccessKey: "private-secret",
  };
  const send = jest.spyOn(S3Client.prototype, "send").mockImplementation(async (command) => {
    if (command instanceof GetObjectCommand) {
      return { Body: { transformToByteArray: async () => Buffer.from("image") } };
    }
    return {};
  });
  const storage = new S3ObjectStorageService();
  const media = new PublicMediaService(config, storage);
  try {
    await media.copyToPrivate(publicKey, privateLocation, privateKey, "image/jpeg");
    expect(send.mock.calls[0][0]).toBeInstanceOf(GetObjectCommand);
    expect(send.mock.calls[0][0].input).toMatchObject({ Bucket: settings.PUBLIC_MEDIA_BUCKET, Key: publicKey });
    expect(send.mock.calls[1][0]).toBeInstanceOf(PutObjectCommand);
    expect(send.mock.calls[1][0].input).toMatchObject({
      Bucket: settings.PRIVATE_LISTING_UPLOADS_BUCKET,
      Key: privateKey,
      Body: Buffer.from("image"),
      CacheControl: "private, no-store",
    });
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("deletes public objects and purges their exact CDN URL", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({});
  const fetch = jest.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({ success: true }),
  });
  const storage = new S3ObjectStorageService();
  const media = new PublicMediaService(config, storage);
  try {
    await media.remove(key);
    expect(send.mock.calls[0][0]).toBeInstanceOf(DeleteObjectCommand);
    expect(send.mock.calls[0][0].input).toMatchObject({ Bucket: settings.PUBLIC_MEDIA_BUCKET, Key: key });
    expect(fetch).toHaveBeenCalledWith(
      `https://api.cloudflare.com/client/v4/zones/${settings.PUBLIC_MEDIA_CLOUDFLARE_ZONE_ID}/purge_cache`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ files: [`https://media.example.test/${key}`] }),
      }),
    );
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
    fetch.mockRestore();
  }
});

test("fails explicitly when cache-purge configuration is absent", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({});
  const storage = new S3ObjectStorageService();
  const media = new PublicMediaService(
    { get: (name) => ({ ...settings, PUBLIC_MEDIA_CLOUDFLARE_API_TOKEN: "" })[name] },
    storage,
  );
  try {
    await expect(media.remove(key)).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(send).toHaveBeenCalledTimes(1);
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});

test("checks private object existence and treats only not-found responses as absent", async () => {
  const send = jest.spyOn(S3Client.prototype, "send").mockResolvedValue({});
  const storage = new S3ObjectStorageService();
  try {
    await expect(
      storage.exists(
        {
          bucket: settings.PRIVATE_LISTING_UPLOADS_BUCKET,
          region: settings.R2_REGION,
          endpoint: settings.R2_ENDPOINT,
          accessKeyId: "private-key",
          secretAccessKey: "private-secret",
        },
        `listing-images/${imageId}.jpg`,
      ),
    ).resolves.toBe(true);
    expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);

    send.mockRejectedValueOnce(Object.assign(new Error("missing"), { name: "NotFound" }));
    await expect(
      storage.exists(
        {
          bucket: settings.PRIVATE_LISTING_UPLOADS_BUCKET,
          region: settings.R2_REGION,
          endpoint: settings.R2_ENDPOINT,
          accessKeyId: "private-key",
          secretAccessKey: "private-secret",
        },
        `listing-images/${imageId}.jpg`,
      ),
    ).resolves.toBe(false);

    send.mockRejectedValueOnce(new Error("storage unavailable"));
    await expect(
      storage.exists(
        {
          bucket: settings.PRIVATE_LISTING_UPLOADS_BUCKET,
          region: settings.R2_REGION,
          endpoint: settings.R2_ENDPOINT,
          accessKeyId: "private-key",
          secretAccessKey: "private-secret",
        },
        `listing-images/${imageId}.jpg`,
      ),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  } finally {
    storage.onModuleDestroy();
    send.mockRestore();
  }
});
