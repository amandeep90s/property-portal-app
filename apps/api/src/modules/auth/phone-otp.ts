import { createHmac, timingSafeEqual } from "node:crypto";
import { ServiceUnavailableException } from "@nestjs/common";

export function phoneOtpKey(value: string | undefined): Buffer {
  if (!value || !/^[0-9a-f]{64}$/i.test(value)) {
    throw new ServiceUnavailableException("Phone verification is not configured");
  }
  return Buffer.from(value, "hex");
}

export function phoneOtpHash(
  key: Buffer,
  requestId: string,
  userId: string,
  phone: string,
  code: string,
): string {
  return createHmac("sha256", key)
    .update(`phone-otp:${requestId}:${userId}:${phone}:${code}`)
    .digest("hex");
}

export function phoneOtpMatches(storedHash: string, candidateHash: string): boolean {
  if (!/^[0-9a-f]{64}$/.test(storedHash) || !/^[0-9a-f]{64}$/.test(candidateHash)) {
    throw new Error("Stored phone verification hash is invalid");
  }
  return timingSafeEqual(Buffer.from(storedHash, "hex"), Buffer.from(candidateHash, "hex"));
}
