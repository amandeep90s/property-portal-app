import type { Prisma } from "@repo/db";
import { ApplicationError } from "@/common/errors/application-error.js";

export async function lockSellerCapability(transaction: Prisma.TransactionClient, userId: string): Promise<void> {
  const users = await transaction.$queryRaw<{ status: string; emailVerifiedAt: Date | null }[]>`
    SELECT "status", "email_verified_at" AS "emailVerifiedAt"
    FROM "users" WHERE "id" = ${userId}::uuid FOR UPDATE
  `;
  if (!users[0] || users[0].status !== "ACTIVE" || !users[0].emailVerifiedAt) {
    throw new ApplicationError("SESSION_INVALID", "Access session is invalid or expired");
  }
  const roles = await transaction.$queryRaw<{ role: string }[]>`
    SELECT "role" FROM "user_roles" WHERE "user_id" = ${userId}::uuid FOR SHARE
  `;
  if (
    roles.some((item) => item.role === "ADMIN") ||
    !roles.some((item) => item.role === "OWNER" || item.role === "DEALER")
  ) {
    throw new ApplicationError("CAPABILITY_REQUIRED", "An owner or dealer capability is required");
  }
}
