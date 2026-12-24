import type { VerificationListResponse } from "@repo/contracts";

type Verification = VerificationListResponse["items"][number];

export function hasCurrentVerifiedIdentity(items: Verification[]) {
  const now = Date.now();
  return items.some(
    (item) =>
      item.verificationType === "IDENTITY" &&
      item.status === "VERIFIED" &&
      (item.expiresAt === null || new Date(item.expiresAt).getTime() > now),
  );
}
