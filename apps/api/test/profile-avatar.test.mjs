import "reflect-metadata";

import { jest } from "@jest/globals";
import { BadRequestException, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import sharp from "sharp";

import { MAX_AVATAR_BYTES, normalizeAvatar, ProfileAvatarService } from "@/profiles/profile-avatar.service.js";

const userId = "018f0000-0000-7000-8000-000000000001";
const oldKey = `profile-avatars/${userId}/018f0000-0000-7000-8000-000000000002.jpg`;
const settings = {
  OBJECT_STORAGE_BUCKET: "private-test-bucket",
  OBJECT_STORAGE_REGION: "auto",
  OBJECT_STORAGE_ENDPOINT: "https://account.r2.cloudflarestorage.com",
  OBJECT_STORAGE_ACCESS_KEY_ID: "test-key",
  OBJECT_STORAGE_SECRET_ACCESS_KEY: "test-secret",
};
const config = { get: (name) => settings[name] };

async function pngFile() {
  const buffer = await sharp({ create: { width: 1000, height: 800, channels: 3, background: "white" } })
    .png()
    .toBuffer();
  return { buffer, size: buffer.length, mimetype: "image/png" };
}

function setup({ key = null, roles = ["OWNER"], active = true } = {}) {
  const tx = {
    $queryRaw: jest
      .fn()
      .mockResolvedValueOnce(active ? [{ status: "ACTIVE", emailVerifiedAt: new Date() }] : [])
      .mockResolvedValueOnce(roles.map((role) => ({ role })))
      .mockResolvedValueOnce([{ key }]),
    userProfile: { update: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  const prisma = { client: { $transaction: jest.fn((callback) => callback(tx)) } };
  const storage = {
    put: jest.fn(),
    remove: jest.fn(),
    signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed"),
  };
  return { tx, storage, service: new ProfileAvatarService(prisma, storage, config) };
}

test("normalizes images and rejects invalid files", async () => {
  const file = await pngFile();
  const output = await normalizeAvatar(file);
  const metadata = await sharp(output).metadata();
  expect(metadata).toEqual(expect.objectContaining({ format: "jpeg", width: 512 }));
  for (const invalid of [
    undefined,
    { ...file, mimetype: "image/jpeg" },
    { ...file, size: MAX_AVATAR_BYTES + 1 },
    { buffer: Buffer.from("invalid"), size: 7, mimetype: "image/png" },
  ]) {
    await expect(normalizeAvatar(invalid)).rejects.toBeInstanceOf(BadRequestException);
  }
});

test("replaces only the current seller's avatar and deletes the previous object", async () => {
  const { service, tx, storage } = setup({ key: oldKey });
  await expect(service.upload(userId, await pngFile())).resolves.toEqual({ url: "https://example.test/signed" });
  const key = storage.put.mock.calls[0][1];
  expect(key).toMatch(new RegExp(`^profile-avatars/${userId}/[0-9a-f-]{36}\\.jpg$`));
  expect(tx.userProfile.update).toHaveBeenCalledWith({ where: { userId }, data: { profileImageKey: key } });
  expect(storage.remove).toHaveBeenCalledWith(expect.any(Object), oldKey);
});

test("removes the bucket object before clearing its reference", async () => {
  const { service, tx, storage } = setup({ key: oldKey });
  await expect(service.remove(userId)).resolves.toEqual({ url: null });
  expect(storage.remove).toHaveBeenCalledWith(expect.any(Object), oldKey);
  expect(tx.userProfile.update).toHaveBeenCalledWith({ where: { userId }, data: { profileImageKey: null } });
});

test("keeps the reference when storage deletion fails", async () => {
  const { service, tx, storage } = setup({ key: oldKey });
  storage.remove.mockRejectedValue(new Error("storage unavailable"));
  await expect(service.remove(userId)).rejects.toThrow("storage unavailable");
  expect(tx.userProfile.update).not.toHaveBeenCalled();
});

test("rejects inactive users, non-sellers and foreign storage keys", async () => {
  for (const options of [{ active: false }, { roles: [] }, { roles: ["ADMIN", "OWNER"] }]) {
    const { service, storage } = setup(options);
    await expect(service.remove(userId)).rejects.toThrow();
    expect(storage.remove).not.toHaveBeenCalled();
  }
  for (const key of [
    "verification-documents/private.pdf",
    "profile-avatars/018f0000-0000-7000-8000-000000000099/018f0000-0000-7000-8000-000000000002.jpg",
  ]) {
    const { service, storage } = setup({ key });
    await expect(service.remove(userId)).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(storage.remove).not.toHaveBeenCalled();
  }
});

test("cleans up a new object when the database update fails", async () => {
  const { service, tx, storage } = setup();
  tx.userProfile.update.mockRejectedValue(new Error("database failure"));
  await expect(service.upload(userId, await pngFile())).rejects.toThrow("database failure");
  expect(storage.remove).toHaveBeenCalledWith(expect.any(Object), storage.put.mock.calls[0][1]);
});

test("signs public avatars only for active sellers and validates the owner-scoped key", async () => {
  const findFirst = jest.fn().mockResolvedValue({ userId, profileImageKey: oldKey });
  const storage = { signedReadUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
  const service = new ProfileAvatarService({ client: { userProfile: { findFirst } } }, storage, config);
  await expect(service.getPublic("SELLER")).resolves.toEqual({ url: "https://example.test/signed" });
  expect(findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({
        username: "seller",
        user: expect.objectContaining({ status: "ACTIVE", deletedAt: null }),
      }),
    }),
  );
  findFirst.mockResolvedValue(null);
  await expect(service.getPublic("unknown")).resolves.toEqual({ url: null });
  findFirst.mockResolvedValue({ userId: "another-user", profileImageKey: oldKey });
  await expect(service.getPublic("seller")).resolves.toEqual({ url: null });
});

test("accepts exactly 1 MB and rejects larger avatar files", async () => {
  const file = await pngFile();
  const buffer = Buffer.concat([file.buffer, Buffer.alloc(MAX_AVATAR_BYTES - file.size)]);
  await expect(normalizeAvatar({ ...file, buffer, size: buffer.length })).resolves.toBeInstanceOf(Buffer);
  const oversized = Buffer.concat([buffer, Buffer.alloc(1)]);
  await expect(normalizeAvatar({ ...file, buffer: oversized, size: oversized.length })).rejects.toBeInstanceOf(
    BadRequestException,
  );
});

test("does not sign an avatar belonging to another user", async () => {
  const storage = { signedReadUrl: jest.fn() };
  const service = new ProfileAvatarService({}, storage, config);
  await expect(service.publicUrl("another-user", oldKey)).resolves.toBeNull();
  expect(storage.signedReadUrl).not.toHaveBeenCalled();
});

test("public profile and dealer directory expose signed avatars without storage keys", async () => {
  const { ProfilesService } = await import("@/profiles/profiles.service.js");
  const profile = {
    userId,
    profileImageKey: oldKey,
    username: "seller",
    fullName: "Seller",
    bio: null,
    countryCode: "IN",
    countryName: "India",
    stateCode: "PB",
    stateName: "Punjab",
    cityName: "Pathankot",
    businessName: null,
    businessType: null,
    preferredLanguage: "EN",
    user: {
      status: "ACTIVE",
      deletedAt: null,
      roles: [{ role: "DEALER" }],
      phoneVerificationStatus: "NOT_SUBMITTED",
      phoneVerifiedAt: null,
      verifications: [],
    },
  };
  const { user: _user, ...directoryRow } = profile;
  const repository = {
    findByUsername: jest.fn().mockResolvedValue(profile),
    listPublicDealers: jest
      .fn()
      .mockResolvedValue({ rows: [{ ...directoryRow, fullyVerified: false }], hasMore: false }),
  };
  const avatars = { publicUrl: jest.fn().mockResolvedValue("https://example.test/signed") };
  const service = new ProfilesService(repository, avatars);
  const detail = await service.getByUsername("seller");
  const directory = await service.listPublicDealers({ page: 1, pageSize: 12 });
  expect(detail.avatarUrl).toBe("https://example.test/signed");
  expect(directory.items[0].avatarUrl).toBe("https://example.test/signed");
  expect(detail).not.toHaveProperty("profileImageKey");
  expect(directory.items[0]).not.toHaveProperty("profileImageKey");
  expect(directory.items[0]).not.toHaveProperty("userId");
  expect(avatars.publicUrl).toHaveBeenCalledWith(userId, oldKey);
});

test("admin profiles remain private even when they have a public username", async () => {
  const { ProfilesService } = await import("@/profiles/profiles.service.js");
  const repository = {
    findByUsername: jest.fn().mockResolvedValue({ user: { roles: [{ role: "ADMIN" }] } }),
  };
  const avatars = { publicUrl: jest.fn() };
  const service = new ProfilesService(repository, avatars);
  await expect(service.getByUsername("admin-name")).rejects.toBeInstanceOf(NotFoundException);
  expect(avatars.publicUrl).not.toHaveBeenCalled();
});
