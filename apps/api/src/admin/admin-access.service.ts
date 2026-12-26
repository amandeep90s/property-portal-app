import { Injectable, UnauthorizedException } from "@nestjs/common";

import { type AdminAccessResponse, adminAccessResponseSchema } from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminAccessRepository } from "@/admin/repositories/prisma-admin-access.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";

@Injectable()
export class AdminAccessService {
  constructor(private readonly repository: PrismaAdminAccessRepository) {}

  async getMine(principal: AuthPrincipal): Promise<AdminAccessResponse> {
    const rows = await this.repository.findActiveGrants(requireAdminPrincipal(principal));
    if (rows.length === 0) {
      throw new UnauthorizedException("Access session is invalid or expired");
    }

    return adminAccessResponseSchema.parse({
      grants: rows
        .filter((row) => row.permission !== null)
        .map((row) => ({
          permission: row.permission,
          scopeType: row.scopeType,
          ...(row.scopeType === "CITY"
            ? {
                countryCode: row.countryCode,
                stateCode: row.stateCode,
                cityName: row.cityName,
              }
            : {}),
          expiresAt: row.expiresAt?.toISOString() ?? null,
        })),
    });
  }
}
