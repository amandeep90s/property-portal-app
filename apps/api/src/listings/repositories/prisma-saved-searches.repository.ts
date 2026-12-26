import { Injectable } from "@nestjs/common";

import type { SavedSearchCreateInput, SavedSearchListQuery, SavedSearchUpdateInput } from "@repo/contracts";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";

@Injectable()
export class PrismaSavedSearchesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, query: SavedSearchListQuery) {
    return this.prisma.client.$transaction(async (transaction) => {
      const rows = await transaction.savedSearch.findMany({
        where: { userId },
        select: {
          id: true,
          criteria: true,
          alertFrequency: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize + 1,
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SAVED_SEARCHES_VIEWED",
          entityType: "SAVED_SEARCH",
          metadata: {
            page: query.page,
            pageSize: query.pageSize,
            savedSearchIds: rows.slice(0, query.pageSize).map((row) => row.id),
          },
        },
      });
      return rows;
    });
  }

  async create(userId: string, input: SavedSearchCreateInput) {
    const alertFrequency = input.alertFrequency ?? "OFF";
    return this.prisma.client.$transaction(async (transaction) => {
      const savedSearch = await transaction.savedSearch.create({
        data: {
          userId,
          criteria: input.criteria,
          alertFrequency,
          lastCheckedAt: alertFrequency === "OFF" ? null : new Date(),
        },
        select: {
          id: true,
          criteria: true,
          alertFrequency: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SAVED_SEARCH_CREATED",
          entityType: "SAVED_SEARCH",
          entityId: savedSearch.id,
          metadata: { alertFrequency },
        },
      });
      return savedSearch;
    });
  }

  async update(userId: string, id: string, input: SavedSearchUpdateInput) {
    return this.prisma.client.$transaction(async (transaction) => {
      const ownedSearches = await transaction.$queryRaw<{ id: string; alertFrequency: "OFF" | "DAILY" | "WEEKLY" }[]>`
        SELECT "id", "alert_frequency" AS "alertFrequency"
        FROM "saved_searches"
        WHERE "id" = ${id}::uuid AND "user_id" = ${userId}::uuid
        FOR UPDATE
      `;
      if (!ownedSearches[0]) {
        throw new ApplicationError("NOT_FOUND", "Saved search not found");
      }

      const alertFrequency = input.alertFrequency ?? ownedSearches[0].alertFrequency;
      const changedFields = [
        ...(input.criteria === undefined ? [] : ["criteria"]),
        ...(input.alertFrequency === undefined ? [] : ["alertFrequency"]),
      ];
      const savedSearch = await transaction.savedSearch.update({
        where: { id },
        data: {
          ...(input.criteria === undefined ? {} : { criteria: input.criteria }),
          alertFrequency,
          lastCheckedAt: alertFrequency === "OFF" ? null : new Date(),
        },
        select: {
          id: true,
          criteria: true,
          alertFrequency: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SAVED_SEARCH_UPDATED",
          entityType: "SAVED_SEARCH",
          entityId: id,
          metadata: {
            changedFields,
            alertFrequency,
          },
        },
      });
      return savedSearch;
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      const result = await transaction.savedSearch.deleteMany({ where: { id, userId } });
      if (result.count === 0) return;

      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "SAVED_SEARCH_DELETED",
          entityType: "SAVED_SEARCH",
          entityId: id,
          metadata: {},
        },
      });
    });
  }
}
