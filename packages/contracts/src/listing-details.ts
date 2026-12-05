import { z } from "zod";
import { isWholeInrAmount } from "./whole-inr.js";

const amount = z
  .string()
  .refine(
    isWholeInrAmount,
    "Amount must be a non-negative whole-INR string within the database range",
  );
const date = z.iso
  .date()
  .refine((value) => value >= "0001-01-01", "Date must be in the Common Era");
const int = z.number().int().min(-2147483648).max(2147483647);

const fields = z.strictObject({
  availabilityDate: date.nullable().optional(),
  depositAmountInr: amount.nullable().optional(),
  maintenanceAmountInr: amount.nullable().optional(),
  maintenanceIncluded: z.boolean().nullable().optional(),
  brokerageAmountInr: amount.nullable().optional(),
  brokerageDisclosure: z
    .enum(["NONE", "AMOUNT", "NEGOTIABLE", "UNKNOWN"])
    .optional(),
  pgPriceBasis: z
    .enum(["PER_BED", "PER_ROOM", "WHOLE_PROPERTY"])
    .nullable()
    .optional(),
  pgSharingCapacity: int.min(1).nullable().optional(),
  pgMeals: z
    .enum(["INCLUDED", "OPTIONAL", "NOT_PROVIDED", "UNKNOWN"])
    .nullable()
    .optional(),
  reraRegistrationNumber: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .nullable()
    .optional(),
  plotDimensions: z.string().trim().min(1).max(120).nullable().optional(),
  facing: z
    .enum([
      "NORTH",
      "NORTH_EAST",
      "EAST",
      "SOUTH_EAST",
      "SOUTH",
      "SOUTH_WEST",
      "WEST",
      "NORTH_WEST",
      "OTHER",
      "UNKNOWN",
    ])
    .nullable()
    .optional(),
  floorNumber: int.nullable().optional(),
  totalFloors: int.min(0).nullable().optional(),
  constructionYear: int.min(1).max(9999).nullable().optional(),
  possessionStatus: z
    .enum([
      "READY_TO_MOVE",
      "UNDER_CONSTRUCTION",
      "NEW_LAUNCH",
      "RESALE",
      "OTHER",
      "UNKNOWN",
    ])
    .nullable()
    .optional(),
  parking: z.boolean().nullable().optional(),
  gatedCommunity: z.boolean().nullable().optional(),
});

export const listingDetailsPatchSchema = fields.refine(
  (value) => Object.keys(value).length > 0,
  "At least one details field is required",
);

export const listingDetailsResponseSchema = fields.extend({
  availabilityDate: date.nullable(),
  depositAmountInr: amount.nullable(),
  maintenanceAmountInr: amount.nullable(),
  maintenanceIncluded: z.boolean().nullable(),
  brokerageAmountInr: amount.nullable(),
  brokerageDisclosure: z.enum(["NONE", "AMOUNT", "NEGOTIABLE", "UNKNOWN"]),
  pgPriceBasis: z.enum(["PER_BED", "PER_ROOM", "WHOLE_PROPERTY"]).nullable(),
  pgSharingCapacity: int.min(1).nullable(),
  pgMeals: z
    .enum(["INCLUDED", "OPTIONAL", "NOT_PROVIDED", "UNKNOWN"])
    .nullable(),
  reraRegistrationNumber: z.string().nullable(),
  plotDimensions: z.string().nullable(),
  facing: fields.shape.facing.unwrap(),
  floorNumber: int.nullable(),
  totalFloors: int.min(0).nullable(),
  constructionYear: int.min(1).max(9999).nullable(),
  possessionStatus: fields.shape.possessionStatus.unwrap(),
  parking: z.boolean().nullable(),
  gatedCommunity: z.boolean().nullable(),
});

export type ListingDetailsPatch = z.infer<typeof listingDetailsPatchSchema>;
export type ListingDetailsResponse = z.infer<
  typeof listingDetailsResponseSchema
>;
