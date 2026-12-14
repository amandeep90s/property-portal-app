import type { AdminUserListResponse, AdminUserStatusPatch } from "@repo/contracts";

export function userStatusTransition(
  status: AdminUserListResponse["items"][number]["status"],
): AdminUserStatusPatch["status"] | null {
  if (status === "ACTIVE") return "SUSPENDED";
  if (status === "SUSPENDED") return "ACTIVE";
  return null;
}
