import { Injectable } from "@nestjs/common";
import {
  listingDraftInputSchema,
  type ListingDraftInput,
  type ListingDraftPatch,
  type ListingDetailsPatch,
  type LocalityQuery,
  type PropertyTypeQuery,
} from "@repo/contracts";
import { Prisma } from "@repo/db";
import { randomUUID } from "node:crypto";
import { resolveCatalogLocation } from "@/common/catalog-location.js";
import { ApplicationError } from "@/common/errors/application-error.js";
import { PrismaService } from "@/infrastructure/database/prisma.service.js";
import { duplicateMaterialChanges } from "@/listings/duplicate-material-changes.js";

const draftSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  purpose: true,
  propertyTypeId: true,
  countryCode: true,
  countryName: true,
  stateCode: true,
  stateName: true,
  cityName: true,
  localityId: true,
  address: true,
  price: true,
  priceType: true,
  negotiable: true,
  areaValue: true,
  areaSqmNormalized: true,
  areaUnit: true,
  areaBasis: true,
  bedrooms: true,
  bathrooms: true,
  furnishing: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

const detailsSelect = {
  availabilityDate: true,
  depositAmountInr: true,
  maintenanceAmountInr: true,
  maintenanceIncluded: true,
  brokerageAmountInr: true,
  brokerageDisclosure: true,
  pgPriceBasis: true,
  pgSharingCapacity: true,
  pgMeals: true,
  reraRegistrationNumber: true,
  plotDimensions: true,
  facing: true,
  floorNumber: true,
  totalFloors: true,
  constructionYear: true,
  possessionStatus: true,
  parking: true,
  gatedCommunity: true,
} as const;

export type ListingDraftRow = Prisma.ListingGetPayload<{ select: typeof draftSelect }>;
export type ListingDetailsRow = Prisma.PropertyDetailsGetPayload<{ select: typeof detailsSelect }>;
type Transaction = Prisma.TransactionClient;

function draftInput(row: ListingDraftRow): ListingDraftInput {
  return {
    title: row.title,
    description: row.description,
    purpose: row.purpose,
    propertyTypeId: row.propertyTypeId,
    countryCode: row.countryCode,
    stateCode: row.stateCode,
    cityName: row.cityName,
    localityId: row.localityId,
    address: row.address,
    price: row.price?.toString() ?? null,
    priceType: row.priceType,
    negotiable: row.negotiable,
    areaValue: row.areaValue?.toString() ?? null,
    areaUnit: row.areaUnit,
    areaBasis: row.areaBasis,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    furnishing: row.furnishing,
  };
}

async function lockSeller(transaction: Transaction, userId: string): Promise<void> {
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

async function lockDraft(transaction: Transaction, userId: string, id: string): Promise<void> {
  const rows = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "listings" WHERE "id" = ${id}::uuid
      AND "seller_user_id" = ${userId}::uuid AND "status" = 'DRAFT'
      AND "deleted_at" IS NULL FOR UPDATE
  `;
  if (!rows[0]) throw new ApplicationError("NOT_FOUND", "Listing draft not found");
}

async function validateReferences(transaction: Transaction, input: ListingDraftInput) {
  const location = resolveCatalogLocation(input.countryCode, input.stateCode, input.cityName);
  if (!location) {
    throw new ApplicationError("INVALID_INPUT", "Select a valid country, state and city");
  }
  const types = await transaction.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "property_types"
    WHERE "id" = ${input.propertyTypeId}::uuid AND "is_active" = true FOR SHARE
  `;
  const purposes = await transaction.$queryRaw<{ purpose: string }[]>`
    SELECT "purpose" FROM "property_type_purposes"
    WHERE "property_type_id" = ${input.propertyTypeId}::uuid
      AND "purpose" = ${input.purpose}::property_purpose FOR SHARE
  `;
  if (!types[0] || !purposes[0]) {
    throw new ApplicationError("INVALID_INPUT", "Property type is inactive or does not support this purpose");
  }
  if (input.localityId) {
    const localities = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "localities"
      WHERE "id" = ${input.localityId}::uuid AND "is_active" = true
        AND "country_code" = ${location.countryCode}
        AND "state_code" = ${location.stateCode} AND "city_name" = ${location.cityName}
      FOR SHARE
    `;
    if (!localities[0]) {
      throw new ApplicationError("INVALID_INPUT", "Locality is inactive or does not match the selected city");
    }
  }
  return location;
}

function listingData(input: ListingDraftInput, location: NonNullable<ReturnType<typeof resolveCatalogLocation>>) {
  return {
    title: input.title,
    description: input.description,
    purpose: input.purpose,
    propertyTypeId: input.propertyTypeId,
    ...location,
    localityId: input.localityId ?? null,
    address: input.address ?? null,
    price: input.price == null ? null : BigInt(input.price),
    priceType: input.priceType,
    negotiable: input.negotiable ?? false,
    areaValue: input.areaValue ?? null,
    areaUnit: input.areaUnit ?? null,
    areaBasis: input.areaBasis ?? "UNSPECIFIED",
    bedrooms: input.bedrooms ?? null,
    bathrooms: input.bathrooms ?? null,
    furnishing: input.furnishing ?? null,
  } satisfies Prisma.ListingUncheckedUpdateInput;
}

@Injectable()
export class PrismaListingDraftsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listPropertyTypes({ purpose, page, pageSize }: PropertyTypeQuery) {
    return this.prisma.client.propertyType.findMany({
      where: {
        isActive: true,
        ...(purpose ? { purposes: { some: { purpose } } } : {}),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        purposes: { select: { purpose: true }, orderBy: { purpose: "asc" } },
      },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    });
  }

  async listLocalities(query: LocalityQuery) {
    const location = resolveCatalogLocation(query.countryCode, query.stateCode, query.cityName);
    if (!location) throw new ApplicationError("INVALID_INPUT", "Select a valid country, state and city");
    return this.prisma.client.locality.findMany({
      where: {
        countryCode: location.countryCode,
        stateCode: location.stateCode,
        cityName: location.cityName,
        isActive: true,
      },
      select: { id: true, name: true, slug: true, aliases: true, postalCode: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize + 1,
    });
  }

  async create(userId: string, input: ListingDraftInput): Promise<ListingDraftRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      const location = await validateReferences(transaction, input);
      const id = randomUUID();
      const titlePart =
        input.title
          .normalize("NFKD")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 190)
          .replace(/-+$/g, "") || "listing";
      const row = await transaction.listing.create({
        data: {
          ...listingData(input, location),
          id,
          slug: `${titlePart}-${id}`,
          sellerUserId: userId,
          status: "DRAFT",
        },
        select: draftSelect,
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_DRAFT_CREATED",
          entityType: "LISTING",
          entityId: id,
        },
      });
      return row;
    });
  }

  async list(userId: string, page: number, pageSize: number): Promise<ListingDraftRow[]> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      return transaction.listing.findMany({
        where: { sellerUserId: userId, status: "DRAFT", deletedAt: null },
        select: draftSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize + 1,
      });
    });
  }

  async find(userId: string, id: string): Promise<ListingDraftRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      const row = await transaction.listing.findFirst({
        where: { id, sellerUserId: userId, status: "DRAFT", deletedAt: null },
        select: draftSelect,
      });
      if (!row) throw new ApplicationError("NOT_FOUND", "Listing draft not found");
      return row;
    });
  }

  async update(userId: string, id: string, patch: ListingDraftPatch): Promise<ListingDraftRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      await lockDraft(transaction, userId, id);
      const current = await transaction.listing.findUniqueOrThrow({
        where: { id },
        select: draftSelect,
      });
      const parsedInput = listingDraftInputSchema.safeParse({ ...draftInput(current), ...patch });
      if (!parsedInput.success) {
        throw new ApplicationError(
          "INVALID_INPUT",
          "Validation failed",
          parsedInput.error.issues.map(({ path, message }) => ({
            path: path.map(String).join("."),
            message,
          })),
        );
      }
      const input = parsedInput.data;
      const location = await validateReferences(transaction, input);
      const row = await transaction.listing.update({
        where: { id },
        data: {
          ...listingData(input, location),
          ...(patch.areaValue !== undefined ||
          patch.areaUnit !== undefined ||
          patch.areaBasis !== undefined ||
          patch.countryCode !== undefined ||
          patch.stateCode !== undefined ||
          patch.cityName !== undefined ||
          patch.localityId !== undefined ||
          location.countryCode !== current.countryCode ||
          location.stateCode !== current.stateCode ||
          location.cityName !== current.cityName
            ? { areaSqmNormalized: null }
            : {}),
        },
        select: draftSelect,
      });
      const matchingChanges = duplicateMaterialChanges(current, row);
      if (matchingChanges.length) {
        await transaction.$executeRaw`
          UPDATE "listings" SET "duplicate_match_revision" = "duplicate_match_revision" + 1
          WHERE "id" = ${id}::uuid
        `;
      }
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_DRAFT_UPDATED",
          entityType: "LISTING",
          entityId: id,
          metadata: {
            fields: Object.keys(patch).sort(),
            duplicateMatchingFieldsChanged: matchingChanges,
          },
        },
      });
      return row;
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      await lockDraft(transaction, userId, id);
      await transaction.listing.update({
        where: { id },
        data: { deletedAt: new Date() },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_DRAFT_DELETED",
          entityType: "LISTING",
          entityId: id,
        },
      });
    });
  }

  async findDetails(userId: string, id: string): Promise<ListingDetailsRow | null> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      const listing = await transaction.listing.findFirst({
        where: { id, sellerUserId: userId, status: "DRAFT", deletedAt: null },
        select: { details: { select: detailsSelect } },
      });
      if (!listing) throw new ApplicationError("NOT_FOUND", "Listing draft not found");
      return listing.details;
    });
  }

  async updateDetails(userId: string, id: string, patch: ListingDetailsPatch): Promise<ListingDetailsRow> {
    return this.prisma.client.$transaction(async (transaction) => {
      await lockSeller(transaction, userId);
      await lockDraft(transaction, userId, id);
      const { availabilityDate, depositAmountInr, maintenanceAmountInr, brokerageAmountInr, ...other } = patch;
      const data = {
        ...other,
        ...(availabilityDate !== undefined
          ? {
              availabilityDate: availabilityDate === null ? null : new Date(`${availabilityDate}T00:00:00.000Z`),
            }
          : {}),
        ...(depositAmountInr !== undefined
          ? { depositAmountInr: depositAmountInr === null ? null : BigInt(depositAmountInr) }
          : {}),
        ...(maintenanceAmountInr !== undefined
          ? {
              maintenanceAmountInr: maintenanceAmountInr === null ? null : BigInt(maintenanceAmountInr),
            }
          : {}),
        ...(brokerageAmountInr !== undefined
          ? { brokerageAmountInr: brokerageAmountInr === null ? null : BigInt(brokerageAmountInr) }
          : {}),
      } satisfies Prisma.PropertyDetailsUncheckedUpdateInput;
      const row = await transaction.propertyDetails.upsert({
        where: { listingId: id },
        create: { listingId: id, ...data },
        update: data,
        select: detailsSelect,
      });
      await transaction.listing.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { id: true },
      });
      await transaction.auditLog.create({
        data: {
          actorUserId: userId,
          action: "LISTING_DETAILS_UPDATED",
          entityType: "LISTING",
          entityId: id,
          metadata: { fields: Object.keys(patch).sort() },
        },
      });
      return row;
    });
  }
}
