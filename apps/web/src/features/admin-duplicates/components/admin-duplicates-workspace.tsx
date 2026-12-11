"use client";

import { useState } from "react";
import { useIsMutating, useQuery } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import type { DuplicateAppealListResponse, DuplicateCandidateListResponse } from "@repo/contracts";
import { useLocale, useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { adminDuplicatesApi } from "../lib/admin-duplicates-api";
import { getMatchedSignals, isMatchOutdated } from "../lib/matched-signals";
import { DuplicateComparison } from "./duplicate-comparison";

const pageSize = 20;
const maximumPage = 10_000;
const candidateStatuses = ["PENDING", "DUPLICATE", "NOT_DUPLICATE", "AUTHORIZED_CO_LISTING"] as const;
const appealStatuses = ["PENDING", "UPHELD", "OVERTURNED"] as const;
type CandidateStatus = (typeof candidateStatuses)[number];
type AppealStatus = (typeof appealStatuses)[number];
type Candidate = DuplicateCandidateListResponse["items"][number];
type Appeal = DuplicateAppealListResponse["items"][number];
export type DuplicateSuccess = "reviewStarted" | "candidateSuccess" | "appealSuccess";

export function AdminDuplicatesWorkspace() {
  const t = useTranslations("AdminDuplicates");
  const [success, setSuccess] = useState<DuplicateSuccess | null>(null);
  return (
    <div className="grid min-w-0 gap-6">
      {success && (
        <Alert role="status">
          <AlertDescription>{t(success)}</AlertDescription>
        </Alert>
      )}
      <CandidateQueue onSuccess={setSuccess} />
      <AppealQueue onSuccess={setSuccess} />
    </div>
  );
}

function CandidateQueue({ onSuccess }: { onSuccess: (message: DuplicateSuccess) => void }) {
  const t = useTranslations("AdminDuplicates");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<CandidateStatus | "ALL">("PENDING");
  const query = useQuery({
    queryKey: ["admin-duplicates", "candidates", status, page],
    queryFn: () => adminDuplicatesApi.candidates({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("candidatesTitle")}</CardTitle>
          <CardDescription>{t("candidatesDescription")}</CardDescription>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          {t("candidateFilter")}
          <NativeSelect
            value={status}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "ALL" || isCandidateStatus(next)) {
                setStatus(next);
                setPage(1);
              }
            }}
            className="w-full sm:w-56"
          >
            <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
            {candidateStatuses.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t(`candidateStatuses.${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isPending ? (
          <LoadingRows />
        ) : query.isError ? (
          <LoadError error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
                {t("emptyCandidates")}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {query.data.items.map((candidate) => (
                  <CandidateRow key={candidate.id} candidate={candidate} onSuccess={onSuccess} />
                ))}
              </ul>
            )}
            <Pagination
              page={page}
              hasMore={query.data.hasMore}
              pending={query.isFetching}
              onChange={setPage}
              label={t("candidatePages")}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function CandidateRow({
  candidate,
  onSuccess,
}: {
  candidate: Candidate;
  onSuccess: (message: DuplicateSuccess) => void;
}) {
  const t = useTranslations("AdminDuplicates");
  const [open, setOpen] = useState(false);
  const pending = useIsMutating({ mutationKey: ["admin-duplicates", "decision", candidate.id] }) > 0;
  const locale = useLocale();
  const signals = getMatchedSignals(candidate.matchedSignals);
  const outdated = isMatchOutdated(candidate.matchedSignals);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const score = Number(candidate.similarityScore);

  return (
    <li className="min-w-0 space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={candidate.status === "PENDING" ? "secondary" : "outline"}>
          {t(`candidateStatuses.${candidate.status}`)}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {t("createdAt", { date: new Date(candidate.createdAt).toLocaleString(locale) })}
        </span>
      </div>
      <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
        <Field label={t("candidateId")} value={candidate.id} />
        <Field label={t("firstListing")} value={candidate.listingId} />
        <Field label={t("secondListing")} value={candidate.candidateListingId} />
        {candidate.rejectedListingId && <Field label={t("rejectedListing")} value={candidate.rejectedListingId} />}
        {!outdated && candidate.similarityScore.trim() !== "" && Number.isFinite(score) && score >= 0 && score <= 1 && (
          <Field label={t("similarityScore")} value={percent.format(score)} />
        )}
        {candidate.reason && <Field label={t("decisionReason")} value={candidate.reason} />}
      </dl>
      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{t("signalsTitle")}</p>
        {outdated ? (
          <p className="text-sm text-muted-foreground">{t("signalsOutdated")}</p>
        ) : signals.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("signalsUnavailable")}</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {signals.map((signal) => (
              <li key={signal.name}>
                <Badge variant="outline">
                  {t(`signals.${signal.name}`)}:{" "}
                  {typeof signal.value === "boolean" ? t(signal.value ? "yes" : "no") : percent.format(signal.value)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button type="button" variant="outline" aria-expanded={open} disabled={pending} onClick={() => setOpen(!open)}>
        {t(open ? "closeComparison" : "openComparison")}
      </Button>
      {open && (
        <DuplicateComparison
          candidateId={candidate.id}
          decision={candidate.status === "PENDING" ? { kind: "candidate", onSuccess } : undefined}
        />
      )}
    </li>
  );
}

function AppealQueue({ onSuccess }: { onSuccess: (message: DuplicateSuccess) => void }) {
  const t = useTranslations("AdminDuplicates");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<AppealStatus | "ALL">("PENDING");
  const query = useQuery({
    queryKey: ["admin-duplicates", "appeals", status, page],
    queryFn: () => adminDuplicatesApi.appeals({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("appealsTitle")}</CardTitle>
          <CardDescription>{t("appealsDescription")}</CardDescription>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          {t("appealFilter")}
          <NativeSelect
            value={status}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "ALL" || isAppealStatus(next)) {
                setStatus(next);
                setPage(1);
              }
            }}
            className="w-full sm:w-56"
          >
            <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
            {appealStatuses.map((value) => (
              <NativeSelectOption key={value} value={value}>
                {t(`appealStatuses.${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isPending ? (
          <LoadingRows />
        ) : query.isError ? (
          <LoadError error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{t("emptyAppeals")}</p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {query.data.items.map((appeal) => (
                  <AppealRow key={appeal.id} appeal={appeal} onSuccess={onSuccess} />
                ))}
              </ul>
            )}
            <Pagination
              page={page}
              hasMore={query.data.hasMore}
              pending={query.isFetching}
              onChange={setPage}
              label={t("appealPages")}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AppealRow({ appeal, onSuccess }: { appeal: Appeal; onSuccess: (message: DuplicateSuccess) => void }) {
  const t = useTranslations("AdminDuplicates");
  const [open, setOpen] = useState(false);
  const pending = useIsMutating({ mutationKey: ["admin-duplicates", "decision", appeal.candidateId] }) > 0;
  const locale = useLocale();
  return (
    <li className="min-w-0 space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={appeal.status === "PENDING" ? "secondary" : "outline"}>
          {t(`appealStatuses.${appeal.status}`)}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {t("createdAt", { date: new Date(appeal.createdAt).toLocaleString(locale) })}
        </span>
      </div>
      <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
        <Field label={t("appealId")} value={appeal.id} />
        <Field label={t("candidateId")} value={appeal.candidateId} />
        <Field label={t("appealedListing")} value={appeal.listingId} />
        <Field label={t("sellerReason")} value={appeal.reason} />
        {appeal.reviewReason && <Field label={t("decisionReason")} value={appeal.reviewReason} />}
      </dl>
      <Button type="button" variant="outline" aria-expanded={open} disabled={pending} onClick={() => setOpen(!open)}>
        {t(open ? "closeComparison" : "openComparison")}
      </Button>
      {open && (
        <DuplicateComparison
          candidateId={appeal.candidateId}
          decision={appeal.status === "PENDING" ? { kind: "appeal", appealId: appeal.id, onSuccess } : undefined}
        />
      )}
    </li>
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

function LoadingRows() {
  const t = useTranslations("AdminDuplicates");
  return (
    <div role="status" aria-label={t("loading")} className="space-y-3">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("AdminDuplicates");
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
  page,
  hasMore,
  pending,
  onChange,
  label,
}: {
  page: number;
  hasMore: boolean;
  pending: boolean;
  onChange: (page: number) => void;
  label: string;
}) {
  const t = useTranslations("AdminDuplicates");
  return (
    <div className="space-y-2">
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
          disabled={!hasMore || page >= maximumPage || pending}
          onClick={() => onChange(page + 1)}
        >
          {t("next")}
        </Button>
      </nav>
      {hasMore && page >= maximumPage && <p className="text-xs text-muted-foreground">{t("pageLimit")}</p>}
    </div>
  );
}

function isCandidateStatus(value: string): value is CandidateStatus {
  return candidateStatuses.some((status) => status === value);
}

function isAppealStatus(value: string): value is AppealStatus {
  return appealStatuses.some((status) => status === value);
}
