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
import { FormCombobox } from "@/components/form/form-combobox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

export function AdminModerationWorkspace({ queue }: { queue: "reports" | "reviews" }) {
  return <div className="grid min-w-0 gap-6">{queue === "reports" ? <ReportsQueue /> : <ReviewsQueue />}</div>;
}

function ReportsQueue() {
  const t = useTranslations("AdminModeration");
  const comboT = useTranslations("Combobox");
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
  const statusOptions = [
    { value: "ALL", label: t("allStatuses") },
    ...reportStatuses.map((value) => ({ value, label: t(`statuses.${value}`) })),
  ];
  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="gap-4 border-b border-border/70 bg-muted/20 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("reportsTitle")}</CardTitle>
          <CardDescription>{t("reportsDescription")}</CardDescription>
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="admin-reports-status-filter">{t("reportFilter")}</label>
          <Combobox<{ value: string; label: string }>
            items={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? null}
            onValueChange={(option) => {
              const value = option?.value ?? "";
              if (value === "ALL" || isReportStatus(value)) {
                setStatus(value);
                setPage(1);
                setSuccess(false);
              }
            }}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id="admin-reports-status-filter" className="w-full sm:w-56" showClear />
            <ComboboxContent>
              <ComboboxEmpty>{comboT("noOptions")}</ComboboxEmpty>
              <ComboboxList>
                {(option: (typeof statusOptions)[number]) => (
                  <ComboboxItem key={option.value} value={option}>
                    {option.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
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
              <div className="overflow-hidden rounded-lg border border-border/70">
                <Table aria-label={t("reportsTitle")}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("reportId")}</TableHead>
                      <TableHead>{t("targetType")}</TableHead>
                      <TableHead>{t("reportReason")}</TableHead>
                      <TableHead>{t("reportDescription")}</TableHead>
                      <TableHead>{t("statusLabel")}</TableHead>
                      <TableHead>{t("decision")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.items.map((report) => (
                      <TableRow key={`${report.id}-${report.status}`}>
                        <TableCell className="max-w-56 whitespace-normal">
                          <div className="space-y-1">
                            <p className="break-all font-medium">{report.id}</p>
                            <p className="text-xs text-muted-foreground">
                              {t("createdAt", { date: new Date(report.createdAt).toLocaleString(locale) })}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-64 whitespace-normal">
                          <p>{t(`targets.${report.targetType}`)}</p>
                          <p className="break-all text-xs text-muted-foreground">{report.targetId}</p>
                        </TableCell>
                        <TableCell className="max-w-48 whitespace-normal">{t(`reasons.${report.reason}`)}</TableCell>
                        <TableCell className="max-w-72 whitespace-normal">
                          <p className="wrap-break-word">{report.description || "—"}</p>
                          {report.reporterUserId && (
                            <p className="mt-1 break-all text-xs text-muted-foreground">
                              {t("reporterId")}: {report.reporterUserId}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{t(`statuses.${report.status}`)}</Badge>
                        </TableCell>
                        <TableCell className="min-w-72 whitespace-normal">
                          <ReportDecision
                            report={report}
                            onStart={() => setSuccess(false)}
                            onSuccess={() => setSuccess(true)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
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
  const comboT = useTranslations("Combobox");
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
  const statusOptions = [
    { value: "ALL", label: t("allStatuses") },
    ...reviewStatuses.map((value) => ({ value, label: t(`statuses.${value}`) })),
  ];
  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="gap-4 border-b border-border/70 bg-muted/20 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("reviewsTitle")}</CardTitle>
          <CardDescription>{t("reviewsDescription")}</CardDescription>
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="admin-reviews-status-filter">{t("reviewFilter")}</label>
          <Combobox<{ value: string; label: string }>
            items={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? null}
            onValueChange={(option) => {
              const value = option?.value ?? "";
              if (value === "ALL" || isReviewStatus(value)) {
                setStatus(value);
                setPage(1);
                setSuccess(false);
              }
            }}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id="admin-reviews-status-filter" className="w-full sm:w-56" showClear />
            <ComboboxContent>
              <ComboboxEmpty>{comboT("noOptions")}</ComboboxEmpty>
              <ComboboxList>
                {(option: (typeof statusOptions)[number]) => (
                  <ComboboxItem key={option.value} value={option}>
                    {option.label}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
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
              <div className="overflow-hidden rounded-lg border border-border/70">
                <Table aria-label={t("reviewsTitle")}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("reviewId")}</TableHead>
                      <TableHead>{t("targetType")}</TableHead>
                      <TableHead>{t("reviewerId")}</TableHead>
                      <TableHead>{t("rating")}</TableHead>
                      <TableHead>{t("reviewText")}</TableHead>
                      <TableHead>{t("statusLabel")}</TableHead>
                      <TableHead>{t("decision")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.items.map((review) => (
                      <TableRow key={`${review.id}-${review.status}`}>
                        <TableCell className="max-w-56 whitespace-normal">
                          <div className="space-y-1">
                            <p className="break-all font-medium">{review.id}</p>
                            <p className="text-xs text-muted-foreground">
                              {t("createdAt", { date: new Date(review.createdAt).toLocaleString(locale) })}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-64 whitespace-normal">
                          <p>{t(`targets.${review.contextType}`)}</p>
                          <p className="break-all text-xs text-muted-foreground">{review.contextId}</p>
                          <p className="mt-1 break-all text-xs text-muted-foreground">
                            {t("reviewedId")}: {review.reviewedUserId}
                          </p>
                        </TableCell>
                        <TableCell className="max-w-48 break-all whitespace-normal">{review.reviewerUserId}</TableCell>
                        <TableCell>{t("ratingValue", { rating: review.rating })}</TableCell>
                        <TableCell className="max-w-80 whitespace-normal wrap-break-word">
                          {review.review || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{t(`statuses.${review.status}`)}</Badge>
                        </TableCell>
                        <TableCell className="min-w-72 whitespace-normal">
                          <ReviewDecision
                            review={review}
                            onStart={() => setSuccess(false)}
                            onSuccess={() => setSuccess(true)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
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
  const comboT = useTranslations("Combobox");
  const form = useForm<{ status: Decision; reason: string }>({
    defaultValues: { status: decisions[0], reason: "" },
  });
  const reasonId = useId();
  const inputId = useId();
  return (
    <form
      className="grid max-w-xl gap-3 border-t border-border pt-4"
      onSubmit={form.handleSubmit(({ status, reason }) => {
        if (!decisions.includes(status)) {
          form.setError("status", { message: t("decisionUnavailable") });
          return;
        }
        onSubmit(status, reason.trim());
      })}
    >
      <FormCombobox
        control={form.control}
        name="status"
        label={t("decision")}
        options={decisions.map((value) => ({ value, label: t(`decisions.${value}`) }))}
        placeholder={t("decision")}
        emptyMessage={comboT("noOptions")}
        disabled={pending}
        onValueChange={() => form.clearErrors("status")}
      />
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
