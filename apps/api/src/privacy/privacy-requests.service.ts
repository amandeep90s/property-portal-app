import { Injectable } from "@nestjs/common";

import type {
  AdminPrivacyRequestListResponse,
  AdminPrivacyRequestPatch,
  AdminPrivacyRequestPatchResponse,
  AdminPrivacyRequestQuery,
  PrivacyRequestCreate,
  PrivacyRequestListQuery,
  PrivacyRequestListResponse,
  PrivacyRequestResponse,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { PrivacyRequestsRepository } from "@/privacy/privacy-requests.repository.js";

@Injectable()
export class PrivacyRequestsService {
  constructor(private readonly repository: PrivacyRequestsRepository) {}

  async create(user: AuthPrincipal, input: PrivacyRequestCreate): Promise<PrivacyRequestResponse> {
    return this.serialize(await this.repository.create(user.userId, input));
  }

  async listMine(user: AuthPrincipal, query: PrivacyRequestListQuery): Promise<PrivacyRequestListResponse> {
    const rows = await this.repository.listMine(user.userId, query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => this.serialize(row)),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async listAdmin(user: AuthPrincipal, query: AdminPrivacyRequestQuery): Promise<AdminPrivacyRequestListResponse> {
    const rows = await this.repository.listAdmin(requireAdminPrincipal(user), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...this.serialize(row),
        userId: row.userId,
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  async changeStatus(
    user: AuthPrincipal,
    id: string,
    input: AdminPrivacyRequestPatch,
  ): Promise<AdminPrivacyRequestPatchResponse> {
    const row = await this.repository.changeStatus(requireAdminPrincipal(user), id, input);
    return { ...row, resolvedAt: row.resolvedAt?.toISOString() ?? null };
  }

  private serialize<T extends { createdAt: Date; resolvedAt: Date | null }>(
    row: T,
  ): Omit<T, "createdAt" | "resolvedAt"> & { createdAt: string; resolvedAt: string | null } {
    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      resolvedAt: row.resolvedAt?.toISOString() ?? null,
    };
  }
}
