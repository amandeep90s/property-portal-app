import { Injectable } from "@nestjs/common";

import {
  type AdminServiceDecision,
  type AdminServicesQuery,
  type ServiceCategoryAdminCreate,
  type ServiceCategoryAdminPatch,
  type ServiceCreateInput,
  type ServiceListQuery,
  type ServiceUpdateInput,
} from "@repo/contracts";
import { requireAdminPrincipal } from "@/admin/admin-authorization.js";
import type { AuthPrincipal } from "@/auth/auth.types.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaServicesRepository } from "@/services/repositories/prisma-services.repository.js";

@Injectable()
export class ServicesService {
  constructor(private readonly repository: PrismaServicesRepository) {}

  listCategories() {
    return this.repository.listCategories();
  }

  async listPublic(query: ServiceListQuery) {
    const rows = await this.repository.listPublic(query);
    return paginate(rows, query.page, query.pageSize);
  }

  async getPublic(id: string) {
    const service = await this.repository.getPublic(id);
    if (!service) throw new ApplicationError("NOT_FOUND", "Service not found");
    return service;
  }

  async listMine(principal: AuthPrincipal, page: number, pageSize: number) {
    const rows = await this.repository.listForProvider(principal.userId, page, pageSize);
    return paginate(rows, page, pageSize);
  }

  create(principal: AuthPrincipal, input: ServiceCreateInput) {
    return this.repository.create(principal.userId, input);
  }

  update(principal: AuthPrincipal, id: string, patch: ServiceUpdateInput) {
    return this.repository.update(principal.userId, id, patch);
  }

  submit(principal: AuthPrincipal, id: string) {
    return this.repository.submit(principal.userId, id).then((result) => ({
      ...result,
      updatedAt: result.updatedAt.toISOString(),
    }));
  }

  delete(principal: AuthPrincipal, id: string) {
    return this.repository.delete(principal.userId, id);
  }

  async listForModeration(principal: AuthPrincipal, query: AdminServicesQuery) {
    const rows = await this.repository.listForModeration(requireAdminPrincipal(principal), query);
    return paginate(rows, query.page, query.pageSize);
  }

  decide(principal: AuthPrincipal, id: string, decision: AdminServiceDecision) {
    return this.repository.decide(requireAdminPrincipal(principal), id, decision).then((result) => ({
      ...result,
      updatedAt: result.updatedAt.toISOString(),
    }));
  }

  async listAdminCategories(principal: AuthPrincipal, page: number, pageSize: number) {
    const rows = await this.repository.listAdminCategories(requireAdminPrincipal(principal), page, pageSize);
    return paginate(rows, page, pageSize);
  }

  createCategory(principal: AuthPrincipal, input: ServiceCategoryAdminCreate) {
    return this.repository.createCategory(requireAdminPrincipal(principal), input);
  }

  updateCategory(principal: AuthPrincipal, id: string, patch: ServiceCategoryAdminPatch) {
    return this.repository.updateCategory(requireAdminPrincipal(principal), id, patch);
  }
}

function paginate<T>(rows: T[], page: number, pageSize: number) {
  const hasMore = rows.length > pageSize;
  return {
    items: rows.slice(0, pageSize),
    page,
    pageSize,
    hasMore,
  };
}
