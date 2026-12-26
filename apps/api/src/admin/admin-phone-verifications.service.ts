import { Injectable } from "@nestjs/common";

import type {
  AdminPhoneVerificationDecisionResponse,
  AdminPhoneVerificationDetailResponse,
  AdminPhoneVerificationListResponse,
  AdminPhoneVerificationQuery,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminPhoneVerificationsRepository } from "@/admin/repositories/prisma-admin-phone-verifications.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminPhoneVerificationsService {
  constructor(private readonly repository: PrismaAdminPhoneVerificationsRepository) {}

  async list(
    principal: AuthPrincipal,
    query: AdminPhoneVerificationQuery,
  ): Promise<AdminPhoneVerificationListResponse> {
    const admin = requireAdminPrincipal(principal);
    const rows = await this.repository.list(admin, query);
    return {
      items: rows.slice(0, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  getDetail(principal: AuthPrincipal, id: string): Promise<AdminPhoneVerificationDetailResponse> {
    return this.repository.getDetail(requireAdminPrincipal(principal), id);
  }

  approve(principal: AuthPrincipal, id: string): Promise<AdminPhoneVerificationDecisionResponse> {
    return this.repository.approve(requireAdminPrincipal(principal), id);
  }

  reject(principal: AuthPrincipal, id: string, reason: string): Promise<AdminPhoneVerificationDecisionResponse> {
    return this.repository.reject(requireAdminPrincipal(principal), id, reason);
  }
}
