import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { ServiceUnavailableException } from "@nestjs/common";

function keyBytes(key: string | undefined): Buffer {
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    throw new ServiceUnavailableException("Admin MFA encryption key is not configured");
  }
  return Buffer.from(key, "hex");
}

export function encryptAdminMfaSecret(userId: string, secret: string, key: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyBytes(key), iv);
  cipher.setAAD(Buffer.from(userId, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptAdminMfaSecret(
  userId: string,
  value: string,
  key: string | undefined,
): string {
  const encryptionKey = keyBytes(key);
  const parts = value.split(".");
  if (
    parts.length !== 4 ||
    parts[0] !== "v1" ||
    !parts.slice(1).every((part) => /^[A-Za-z0-9_-]+$/.test(part))
  ) {
    throw new ServiceUnavailableException("Admin MFA credential is invalid");
  }
  const iv = Buffer.from(parts[1], "base64url");
  const tag = Buffer.from(parts[2], "base64url");
  const ciphertext = Buffer.from(parts[3], "base64url");
  if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
    throw new ServiceUnavailableException("Admin MFA credential is invalid");
  }

  try {
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey, iv);
    decipher.setAAD(Buffer.from(userId, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    throw new ServiceUnavailableException("Admin MFA credential could not be decrypted");
  }
}
