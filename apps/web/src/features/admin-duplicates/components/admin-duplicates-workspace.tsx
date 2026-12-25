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

export function AdminDuplicatesWorkspace({ queue }: { queue: "candidates" | "appeals" }) {
  const t = useTranslations("AdminDuplicates");
  const [success, setSuccess] = useState<DuplicateSuccess | null>(null);
  return (
    <div className="grid min-w-0 gap-6">
      {success && (
        <Alert role="status">
          <AlertDescription>{t(success)}</AlertDescription>
        </Alert>
      )}
      {queue === "candidates" ? <CandidateQueue onSuccess={setSuccess} /> : <AppealQueue onSuccess={setSuccess} />}
    </div>
  );
}

function CandidateQueue({ onSuccess }: { onSuccess: (message: DuplicateSuccess) => void }) {
  const t = useTranslations("AdminDuplicates");
  const comboT = useTranslations("Combobox");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<CandidateStatus | "ALL">("PENDING");
  const query = useQuery({
    queryKey: ["admin-duplicates", "candidates", status, page],
    queryFn: () => adminDuplicatesApi.candidates({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });
  const statusOptions = [
    { value: "ALL", label: t("allStatuses") },
    ...candidateStatuses.map((value) => ({ value, label: t(`candidateStatuses.${value}`) })),
  ];

  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="gap-4 border-b border-border/70 bg-muted/20 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("candidatesTitle")}</CardTitle>
          <CardDescription>{t("candidatesDescription")}</CardDescription>
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="admin-candidate-status-filter">{t("candidateFilter")}</label>
          <Combobox<{ value: string; label: string }>
            items={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? null}
            onValueChange={(option) => {
              const next = option?.value ?? "";
              if (next === "ALL" || isCandidateStatus(next)) {
                setStatus(next);
                setPage(1);
              }
            }}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id="admin-candidate-status-filter" className="w-full sm:w-56" showClear />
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
              <div className="overflow-hidden rounded-lg border border-border/70">
                <Table aria-label={t("candidatesTitle")}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("candidateId")}</TableHead>
                      <TableHead>{t("firstListing")}</TableHead>
                      <TableHead>{t("secondListing")}</TableHead>
                      <TableHead>{t("candidateFilter")}</TableHead>
                      <TableHead>{t("signalsTitle")}</TableHead>
                      <TableHead>{t("openComparison")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.items.map((candidate) => (
                      <CandidateRow key={candidate.id} candidate={candidate} onSuccess={onSuccess} />
                    ))}
                  </TableBody>
                </Table>
              </div>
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
    <>
      <TableRow>
        <TableCell className="max-w-56 whitespace-normal">
          <div className="space-y-1">
            <p className="break-all font-medium">{candidate.id}</p>
            <p className="text-xs text-muted-foreground">
              {t("createdAt", { date: new Date(candidate.createdAt).toLocaleString(locale) })}
            </p>
          </div>
        </TableCell>
        <TableCell className="max-w-48 break-all whitespace-normal">{candidate.listingId}</TableCell>
        <TableCell className="max-w-48 break-all whitespace-normal">{candidate.candidateListingId}</TableCell>
        <TableCell>
          <Badge variant={candidate.status === "PENDING" ? "secondary" : "outline"}>
            {t(`candidateStatuses.${candidate.status}`)}
          </Badge>
        </TableCell>
        <TableCell className="max-w-72 whitespace-normal">
          {outdated ? (
            <span className="text-sm text-muted-foreground">{t("signalsOutdated")}</span>
          ) : signals.length === 0 ? (
            <span className="text-sm text-muted-foreground">{t("signalsUnavailable")}</span>
          ) : (
            <div className="flex flex-wrap gap-1">
              {signals.map((signal) => (
                <Badge key={signal.name} variant="outline">
                  {t(`signals.${signal.name}`)}:{" "}
                  {typeof signal.value === "boolean" ? t(signal.value ? "yes" : "no") : percent.format(signal.value)}
                </Badge>
              ))}
            </div>
          )}
        </TableCell>
        <TableCell>
          <Button
            type="button"
            variant="outline"
            aria-expanded={open}
            disabled={pending}
            onClick={() => setOpen(!open)}
          >
            {t(open ? "closeComparison" : "openComparison")}
          </Button>
        </TableCell>
      </TableRow>
      {open && (
        <TableRow>
          <TableCell colSpan={6} className="whitespace-normal">
            <div className="grid gap-3">
              {candidate.rejectedListingId && (
                <p className="text-sm text-muted-foreground">
                  {t("rejectedListing")}: <span className="break-all">{candidate.rejectedListingId}</span>
                </p>
              )}
              {candidate.reason && (
                <p className="text-sm text-muted-foreground">
                  {t("decisionReason")}: {candidate.reason}
                </p>
              )}
              {!outdated &&
                candidate.similarityScore.trim() !== "" &&
                Number.isFinite(score) &&
                score >= 0 &&
                score <= 1 && (
                  <p className="text-sm text-muted-foreground">
                    {t("similarityScore")}: {percent.format(score)}
                  </p>
                )}
              <DuplicateComparison
                candidateId={candidate.id}
                decision={candidate.status === "PENDING" ? { kind: "candidate", onSuccess } : undefined}
              />
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

function AppealQueue({ onSuccess }: { onSuccess: (message: DuplicateSuccess) => void }) {
  const t = useTranslations("AdminDuplicates");
  const comboT = useTranslations("Combobox");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<AppealStatus | "ALL">("PENDING");
  const query = useQuery({
    queryKey: ["admin-duplicates", "appeals", status, page],
    queryFn: () => adminDuplicatesApi.appeals({ page, pageSize, ...(status === "ALL" ? {} : { status }) }),
    gcTime: 0,
    retry: false,
  });
  const statusOptions = [
    { value: "ALL", label: t("allStatuses") },
    ...appealStatuses.map((value) => ({ value, label: t(`appealStatuses.${value}`) })),
  ];

  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="gap-4 border-b border-border/70 bg-muted/20 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("appealsTitle")}</CardTitle>
          <CardDescription>{t("appealsDescription")}</CardDescription>
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="admin-appeal-status-filter">{t("appealFilter")}</label>
          <Combobox<{ value: string; label: string }>
            items={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? null}
            onValueChange={(option) => {
              const next = option?.value ?? "";
              if (next === "ALL" || isAppealStatus(next)) {
                setStatus(next);
                setPage(1);
              }
            }}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id="admin-appeal-status-filter" className="w-full sm:w-56" showClear />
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
        {query.isPending ? (
          <LoadingRows />
        ) : query.isError ? (
          <LoadError error={query.error} retry={() => void query.refetch()} />
        ) : (
          <>
            {query.data.items.length === 0 ? (
              <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{t("emptyAppeals")}</p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/70">
                <Table aria-label={t("appealsTitle")}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("appealId")}</TableHead>
                      <TableHead>{t("candidateId")}</TableHead>
                      <TableHead>{t("appealedListing")}</TableHead>
                      <TableHead>{t("appealFilter")}</TableHead>
                      <TableHead>{t("sellerReason")}</TableHead>
                      <TableHead>{t("openComparison")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.items.map((appeal) => (
                      <AppealRow key={appeal.id} appeal={appeal} onSuccess={onSuccess} />
                    ))}
                  </TableBody>
                </Table>
              </div>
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
    <>
      <TableRow>
        <TableCell className="max-w-56 whitespace-normal">
          <div className="space-y-1">
            <p className="break-all font-medium">{appeal.id}</p>
            <p className="text-xs text-muted-foreground">
              {t("createdAt", { date: new Date(appeal.createdAt).toLocaleString(locale) })}
            </p>
          </div>
        </TableCell>
        <TableCell className="max-w-48 break-all whitespace-normal">{appeal.candidateId}</TableCell>
        <TableCell className="max-w-48 break-all whitespace-normal">{appeal.listingId}</TableCell>
        <TableCell>
          <Badge variant={appeal.status === "PENDING" ? "secondary" : "outline"}>
            {t(`appealStatuses.${appeal.status}`)}
          </Badge>
        </TableCell>
        <TableCell className="max-w-80 whitespace-normal">{appeal.reason}</TableCell>
        <TableCell>
          <Button
            type="button"
            variant="outline"
            aria-expanded={open}
            disabled={pending}
            onClick={() => setOpen(!open)}
          >
            {t(open ? "closeComparison" : "openComparison")}
          </Button>
        </TableCell>
      </TableRow>
      {open && (
        <TableRow>
          <TableCell colSpan={6} className="whitespace-normal">
            <div className="grid gap-3">
              {appeal.reviewReason && (
                <p className="text-sm text-muted-foreground">
                  {t("decisionReason")}: {appeal.reviewReason}
                </p>
              )}
              <DuplicateComparison
                candidateId={appeal.candidateId}
                decision={appeal.status === "PENDING" ? { kind: "appeal", appealId: appeal.id, onSuccess } : undefined}
              />
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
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
