"use client";

import { useId, useState } from "react";
import { ApiClientError } from "@repo/api-client";
import type {
  AdminReportListResponse,
  AdminReportQuery,
  AdminReviewListResponse,
  AdminReviewQuery,
} from "@repo/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { adminModerationApi } from "../lib/admin-moderation-api";
import { reportDecisions, reviewDecisions } from "../lib/transitions";

const pageSize = 20;
const reportStatuses = ["OPEN", "UNDER_REVIEW", "RESOLVED", "DISMISSED"] as const;
const reviewStatuses = ["PENDING", "APPROVED", "REJECTED", "HIDDEN"] as const;
type Report = AdminReportListResponse["items"][number];
type Review = AdminReviewListResponse["items"][number];
type ReportFilter = NonNullable<AdminReportQuery["status"]> | "ALL";
type ReviewFilter = NonNullable<AdminReviewQuery["status"]> | "ALL";
type Decision = "RESOLVED" | "DISMISSED" | "APPROVED" | "REJECTED" | "HIDDEN";

export function AdminModerationWorkspace() {
  return (
    <div className="grid min-w-0 gap-6">
      <ReportsQueue />
      <ReviewsQueue />
    </div>
  );
}

function ReportsQueue() {
  const t = useTranslations("AdminModeration");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ReportFilter>("OPEN");
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["admin-moderation", "reports", status, page],
    queryFn: () => adminModerationApi.reports({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });
  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("reportsTitle")}</CardTitle>
          <CardDescription>{t("reportsDescription")}</CardDescription>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          {t("reportFilter")}
          <NativeSelect
            value={status}
            className="w-full sm:w-56"
            onChange={(event) => {
              const value = event.target.value;
              if (value === "ALL" || isReportStatus(value)) {
                setStatus(value);
                setPage(1);
                setSuccess(false);
              }
            }}
          >
            <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
            {reportStatuses.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t(`statuses.${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </CardHeader>
      <CardContent className="space-y-4">
        {success && (
          <Alert role="status">
            <AlertDescription>{t("reportSuccess")}</AlertDescription>
          </Alert>
        )}
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <LoadError error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <Empty />
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {query.data.items.map((report) => (
                  <li key={`${report.id}-${report.status}`} className="min-w-0 space-y-4 p-4">
                    <RowHeader
                      status={t(`statuses.${report.status}`)}
                      date={new Date(report.createdAt).toLocaleString(locale)}
                    />
                    <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
                      <Field label={t("reportId")} value={report.id} />
                      <Field label={t("targetType")} value={t(`targets.${report.targetType}`)} />
                      <Field label={t("targetId")} value={report.targetId} />
                      <Field label={t("reportReason")} value={t(`reasons.${report.reason}`)} />
                      {report.reporterUserId && <Field label={t("reporterId")} value={report.reporterUserId} />}
                      {report.description && <Field label={t("reportDescription")} value={report.description} />}
                    </dl>
                    <ReportDecision
                      report={report}
                      onStart={() => setSuccess(false)}
                      onSuccess={() => setSuccess(true)}
                    />
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              label={t("reportsPagination")}
              page={page}
              hasMore={query.data.hasMore}
              pending={query.isFetching}
              onChange={(next) => {
                setPage(next);
                setSuccess(false);
              }}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ReviewsQueue() {
  const t = useTranslations("AdminModeration");
  const locale = useLocale();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ReviewFilter>("PENDING");
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["admin-moderation", "reviews", status, page],
    queryFn: () => adminModerationApi.reviews({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });
  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("reviewsTitle")}</CardTitle>
          <CardDescription>{t("reviewsDescription")}</CardDescription>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          {t("reviewFilter")}
          <NativeSelect
            value={status}
            className="w-full sm:w-56"
            onChange={(event) => {
              const value = event.target.value;
              if (value === "ALL" || isReviewStatus(value)) {
                setStatus(value);
                setPage(1);
                setSuccess(false);
              }
            }}
          >
            <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
            {reviewStatuses.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t(`statuses.${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </CardHeader>
      <CardContent className="space-y-4">
        {success && (
          <Alert role="status">
            <AlertDescription>{t("reviewSuccess")}</AlertDescription>
          </Alert>
        )}
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <LoadError error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <Empty />
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {query.data.items.map((review) => (
                  <li key={`${review.id}-${review.status}`} className="min-w-0 space-y-4 p-4">
                    <RowHeader
                      status={t(`statuses.${review.status}`)}
                      date={new Date(review.createdAt).toLocaleString(locale)}
                    />
                    <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
                      <Field label={t("reviewId")} value={review.id} />
                      <Field label={t("targetType")} value={t(`targets.${review.contextType}`)} />
                      <Field label={t("targetId")} value={review.contextId} />
                      <Field label={t("reviewerId")} value={review.reviewerUserId} />
                      <Field label={t("reviewedId")} value={review.reviewedUserId} />
                      <Field label={t("rating")} value={t("ratingValue", { rating: review.rating })} />
                      {review.review && <Field label={t("reviewText")} value={review.review} />}
                    </dl>
                    <ReviewDecision
                      review={review}
                      onStart={() => setSuccess(false)}
                      onSuccess={() => setSuccess(true)}
                    />
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              label={t("reviewsPagination")}
              page={page}
              hasMore={query.data.hasMore}
              pending={query.isFetching}
              onChange={(next) => {
                setPage(next);
                setSuccess(false);
              }}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ReportDecision({
  report,
  onStart,
  onSuccess,
}: {
  report: Report;
  onStart: () => void;
  onSuccess: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: { status: "RESOLVED" | "DISMISSED"; reason: string }) =>
      adminModerationApi.resolveReport(report.id, input),
    onSuccess: async () => {
      onSuccess();
      await queryClient.invalidateQueries({ queryKey: ["admin-moderation", "reports"] });
    },
  });
  const decisions = reportDecisions(report.status);
  if (!decisions.length) return null;
  return (
    <DecisionForm
      decisions={decisions}
      pending={mutation.isPending}
      error={mutation.error}
      onSubmit={(status, reason) => {
        if (status === "RESOLVED" || status === "DISMISSED") {
          onStart();
          mutation.mutate({ status, reason });
        }
      }}
    />
  );
}

function ReviewDecision({
  review,
  onStart,
  onSuccess,
}: {
  review: Review;
  onStart: () => void;
  onSuccess: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (input: { status: "APPROVED" | "REJECTED" | "HIDDEN"; reason: string }) =>
      adminModerationApi.changeReview(review.id, input),
    onSuccess: async () => {
      onSuccess();
      await queryClient.invalidateQueries({ queryKey: ["admin-moderation", "reviews"] });
    },
  });
  const decisions = reviewDecisions(review.status);
  return (
    <DecisionForm
      decisions={decisions}
      pending={mutation.isPending}
      error={mutation.error}
      onSubmit={(status, reason) => {
        if (status === "APPROVED" || status === "REJECTED" || status === "HIDDEN") {
          onStart();
          mutation.mutate({ status, reason });
        }
      }}
    />
  );
}

function DecisionForm({
  decisions,
  pending,
  error,
  onSubmit,
}: {
  decisions: Decision[];
  pending: boolean;
  error: unknown;
  onSubmit: (status: Decision, reason: string) => void;
}) {
  const t = useTranslations("AdminModeration");
  const form = useForm<{ status: Decision; reason: string }>({
    defaultValues: { status: decisions[0], reason: "" },
  });
  const reasonId = useId();
  const statusId = useId();
  const statusErrorId = useId();
  const inputId = useId();
  return (
    <form
      className="grid max-w-xl gap-3 border-t border-border pt-4"
      onSubmit={form.handleSubmit(({ status, reason }) => onSubmit(status, reason.trim()))}
    >
      <label htmlFor={statusId} className="grid gap-1 text-sm font-medium">
        {t("decision")}
        <NativeSelect
          id={statusId}
          {...form.register("status", { validate: (value) => decisions.includes(value) })}
          disabled={pending}
          aria-invalid={Boolean(form.formState.errors.status)}
          aria-describedby={form.formState.errors.status ? statusErrorId : undefined}
        >
          {decisions.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`decisions.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      {form.formState.errors.status && (
        <p id={statusErrorId} role="alert" className="text-sm text-destructive">
          {t("decisionUnavailable")}
        </p>
      )}
      <label htmlFor={inputId} className="grid gap-1 text-sm font-medium">
        {t("decisionReason")}
        <Textarea
          id={inputId}
          {...form.register("reason", {
            validate: (value) => value.trim().length > 0 && value.trim().length <= 500,
          })}
          maxLength={500}
          disabled={pending}
          aria-invalid={Boolean(form.formState.errors.reason)}
          aria-describedby={form.formState.errors.reason ? reasonId : undefined}
        />
      </label>
      {form.formState.errors.reason && (
        <p id={reasonId} role="alert" className="text-sm text-destructive">
          {t("reasonRequired")}
        </p>
      )}
      {error != null && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {error instanceof ApiClientError && (error.status === 401 || error.status === 403)
              ? t("permissionRequired")
              : error instanceof ApiClientError && error.status === 404
                ? t("decisionUnavailable")
                : t("decisionFailed")}
          </AlertDescription>
        </Alert>
      )}
      <Button type="submit" className="w-fit" disabled={pending}>
        {t(pending ? "saving" : "submitDecision")}
      </Button>
    </form>
  );
}

function isReportStatus(value: string): value is NonNullable<AdminReportQuery["status"]> {
  return reportStatuses.some((status) => status === value);
}

function isReviewStatus(value: string): value is NonNullable<AdminReviewQuery["status"]> {
  return reviewStatuses.some((status) => status === value);
}

function RowHeader({ status, date }: { status: string; date: string }) {
  const t = useTranslations("AdminModeration");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="outline">{status}</Badge>
      <span className="text-xs text-muted-foreground">{t("createdAt", { date })}</span>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="break-all whitespace-pre-wrap">{value}</dd>
    </div>
  );
}

function Loading() {
  const t = useTranslations("AdminModeration");
  return (
    <div role="status" aria-label={t("loading")} className="space-y-3">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function Empty() {
  const t = useTranslations("AdminModeration");
  return <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{t("empty")}</p>;
}

function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("AdminModeration");
  const denied = error instanceof ApiClientError && (error.status === 401 || error.status === 403);
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{t(denied ? "permissionRequired" : "loadFailed")}</span>
        <Button type="button" variant="outline" size="sm" onClick={retry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function Pagination({
  label,
  page,
  hasMore,
  pending,
  onChange,
}: {
  label: string;
  page: number;
  hasMore: boolean;
  pending: boolean;
  onChange: (page: number) => void;
}) {
  const t = useTranslations("AdminModeration");
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={page <= 1 || pending}
        onClick={() => onChange(page - 1)}
      >
        {t("previous")}
      </Button>
      <span className="text-sm text-muted-foreground">{t("page", { page })}</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!hasMore || page >= 10000 || pending}
        onClick={() => onChange(page + 1)}
      >
        {t("next")}
      </Button>
      {hasMore && page >= 10000 && <p className="w-full text-xs text-muted-foreground">{t("pageLimit")}</p>}
    </nav>
  );
}
