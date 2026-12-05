import { Injectable } from "@nestjs/common";
import type {
  AdminUserListResponse,
  AdminUserQuery,
  AdminUserStatusPatch,
  AdminUserStatusResponse,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminUsersRepository } from "@/admin/repositories/prisma-admin-users.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminUsersService {
  constructor(private readonly repository: PrismaAdminUsersRepository) {}

  async list(principal: AuthPrincipal, query: AdminUserQuery): Promise<AdminUserListResponse> {
    const rows = await this.repository.list(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  changeStatus(
    principal: AuthPrincipal,
    id: string,
    patch: AdminUserStatusPatch,
  ): Promise<AdminUserStatusResponse> {
    return this.repository.changeStatus(requireAdminPrincipal(principal), id, patch);
  }
}
