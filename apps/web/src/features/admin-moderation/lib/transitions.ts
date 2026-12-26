import type {
  AdminReportListResponse,
  AdminReportResolution,
  AdminReviewListResponse,
  AdminReviewStatus,
} from "@repo/contracts";

type ReportStatus = AdminReportListResponse["items"][number]["status"];
type ReviewStatus = AdminReviewListResponse["items"][number]["status"];

export function isAvailableDecision<T extends string>(value: string, decisions: readonly T[]): value is T {
  return decisions.some((decision) => decision === value);
}

export function reportDecisions(status: ReportStatus): AdminReportResolution["status"][] {
  return status === "OPEN" || status === "UNDER_REVIEW" ? ["RESOLVED", "DISMISSED"] : [];
}

export function reviewDecisions(status: ReviewStatus): AdminReviewStatus["status"][] {
  switch (status) {
    case "PENDING":
    case "HIDDEN":
      return ["APPROVED", "REJECTED"];
    case "APPROVED":
      return ["HIDDEN"];
    case "REJECTED":
      return ["APPROVED"];
  }
}
