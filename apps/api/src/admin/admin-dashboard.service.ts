import { Injectable } from "@nestjs/common";

import type { AdminDashboardResponse } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminDashboardRepository } from "@/admin/repositories/prisma-admin-dashboard.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

function count(value: bigint | null): number {
  if (value === null || value < 0n || value > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Invalid dashboard count");
  }
  return Number(value);
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly repository: PrismaAdminDashboardRepository) {}

  async getDashboard(principal: AuthPrincipal): Promise<AdminDashboardResponse> {
    const row = await this.repository.getDashboard(requireAdminPrincipal(principal));
    return {
      verificationQueue:
        row.verificationPending === null && row.verificationUnderReview === null
          ? null
          : {
              pending: count(row.verificationPending),
              underReview: count(row.verificationUnderReview),
            },
      listings:
        row.listingPendingReview === null && row.listingPublished === null && row.listingActiveInventory === null
          ? null
          : {
              pendingReview: count(row.listingPendingReview),
              published: count(row.listingPublished),
              activeInventory: count(row.listingActiveInventory),
            },
      users: row.userTotal === null ? null : { total: count(row.userTotal) },
      sellers: row.checkedSellerTotal === null ? null : { checkedWithPublishedListing: count(row.checkedSellerTotal) },
      enquiries:
        row.enquiryTotal === null &&
        row.enquiryValid === null &&
        row.enquirySpam === null &&
        row.enquiryContactRevealed === null
          ? null
          : {
              total: count(row.enquiryTotal),
              valid: count(row.enquiryValid),
              spam: count(row.enquirySpam),
              contactRevealed: count(row.enquiryContactRevealed),
            },
    };
  }
}
