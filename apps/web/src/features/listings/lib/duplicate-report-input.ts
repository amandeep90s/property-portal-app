import { listingDuplicateReportCreateSchema } from "@repo/contracts";

export function parseDuplicateReportDescription(description: string) {
  const trimmed = description.trim();
  return listingDuplicateReportCreateSchema.safeParse(trimmed ? { description: trimmed } : {});
}
