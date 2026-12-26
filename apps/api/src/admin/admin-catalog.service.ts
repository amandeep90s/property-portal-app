import { BadRequestException, Injectable } from "@nestjs/common";

import {
  type AdminCatalogQuery,
  type AdminLocalityCreate,
  type AdminLocalityPatch,
  adminLocalityResponseSchema,
  type AdminPropertyTypeCreate,
  type AdminPropertyTypePatch,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import { PrismaAdminCatalogRepository } from "@/admin/repositories/prisma-admin-catalog.repository.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { resolveCatalogLocation } from "@/common/catalog-location.js";

@Injectable()
export class AdminCatalogService {
  constructor(private readonly repository: PrismaAdminCatalogRepository) {}

  async listPropertyTypes(principal: AuthPrincipal, query: AdminCatalogQuery) {
    const rows = await this.repository.listPropertyTypes(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  createPropertyType(principal: AuthPrincipal, input: AdminPropertyTypeCreate) {
    return this.repository.createPropertyType(requireAdminPrincipal(principal), input);
  }

  updatePropertyType(principal: AuthPrincipal, id: string, patch: AdminPropertyTypePatch) {
    return this.repository.updatePropertyType(requireAdminPrincipal(principal), id, patch);
  }

  async listLocalities(principal: AuthPrincipal, query: AdminCatalogQuery) {
    const rows = await this.repository.listLocalities(requireAdminPrincipal(principal), query);
    return {
      items: rows.slice(0, query.pageSize).map((row) => adminLocalityResponseSchema.parse(row)),
      page: query.page,
      pageSize: query.pageSize,
      hasMore: rows.length > query.pageSize,
    };
  }

  createLocality(principal: AuthPrincipal, input: AdminLocalityCreate) {
    const admin = requireAdminPrincipal(principal);
    const location = resolveCatalogLocation(input.countryCode, input.stateCode, input.cityName);
    if (!location) throw new BadRequestException("Select a valid country, state and city");
    return this.repository.createLocality(admin, {
      ...input,
      countryCode: location.countryCode,
      stateCode: location.stateCode,
      cityName: location.cityName,
    });
  }

  async updateLocality(principal: AuthPrincipal, id: string, patch: AdminLocalityPatch) {
    const row = await this.repository.updateLocality(requireAdminPrincipal(principal), id, patch);
    return adminLocalityResponseSchema.parse(row);
  }
}
