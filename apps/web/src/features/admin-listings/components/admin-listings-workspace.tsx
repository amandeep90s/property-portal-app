"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { AdminListingQueueQuery, AdminListingQueueResponse } from "@repo/contracts";
import { ApiClientError } from "@repo/api-client";
import { ArrowUpRightIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminListingsApi } from "../lib/admin-listings-api";

const pageSize = 20;
const maximumPage = 10_000;
type QueueStatus = NonNullable<AdminListingQueueQuery["status"]>;
type QueueItem = AdminListingQueueResponse["items"][number];

export function AdminListingsWorkspace() {
  const t = useTranslations("AdminListings");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<QueueStatus | "ALL">("PENDING_REVIEW");
  const query = useQuery({
    queryKey: ["admin-listings", "queue", status, page],
    queryFn: () =>
      adminListingsApi.getQueue({
        page,
        pageSize,
        ...(status === "ALL" ? {} : { status }),
      }),
    gcTime: 0,
    retry: false,
  });

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("queuePanelTitle")}</CardTitle>
          <CardDescription>{t("queuePanelDescription")}</CardDescription>
        </div>
        <StatusFilter
          value={status}
          onChange={(nextStatus) => {
            setStatus(nextStatus);
            setPage(1);
          }}
        />
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isPending && <LoadingRows />}
        {query.isError && (
          <LoadError message={t(errorTranslationKey(query.error))} onRetry={() => void query.refetch()} />
        )}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
            {t(page === 1 ? "queueEmpty" : "queuePageEmpty")}
          </p>
        )}
        {query.data && query.data.items.length > 0 && (
          <Table aria-label={t("queuePanelTitle")}>
            <TableHeader>
              <TableRow>
                <TableHead>{t("listingTitle")}</TableHead>
                <TableHead>{t("propertyDetails")}</TableHead>
                <TableHead>{t("location")}</TableHead>
                <TableHead>{t("submittedAtLabel")}</TableHead>
                <TableHead>{t("statusLabel")}</TableHead>
                <TableHead>{t("openReview")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.items.map((item) => (
                <ListingQueueRow key={item.id} item={item} />
              ))}
            </TableBody>
          </Table>
        )}
        {query.data && (
          <Pagination page={page} hasMore={query.data.hasMore} isPending={query.isFetching} onPageChange={setPage} />
        )}
      </CardContent>
    </Card>
  );
}

function StatusFilter({
  value,
  onChange,
}: {
  value: QueueStatus | "ALL";
  onChange: (value: QueueStatus | "ALL") => void;
}) {
  const t = useTranslations("AdminListings");

  return (
    <label className="grid gap-1 text-sm font-medium">
      <span>{t("filterByStatus")}</span>
      <NativeSelect
        aria-label={t("filterByStatus")}
        value={value}
        onChange={(event) => onChange(parseStatusFilter(event.target.value))}
        className="w-full sm:w-52"
      >
        <NativeSelectOption value="PENDING_REVIEW">{t("statuses.PENDING_REVIEW")}</NativeSelectOption>
        <NativeSelectOption value="UNDER_REVIEW">{t("statuses.UNDER_REVIEW")}</NativeSelectOption>
        <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
      </NativeSelect>
    </label>
  );
}

function ListingQueueRow({ item }: { item: QueueItem }) {
  const t = useTranslations("AdminListings");
  const locale = useLocale();

  return (
    <TableRow>
      <TableCell className="max-w-72 whitespace-normal">
        <p className="break-words font-medium">{item.title}</p>
        <p className="mt-1 break-all text-xs text-muted-foreground">{item.id}</p>
      </TableCell>
      <TableCell className="whitespace-normal">
        <p>{item.propertyType}</p>
        <p className="text-sm text-muted-foreground">{t(`purposes.${item.purpose}`)}</p>
      </TableCell>
      <TableCell className="max-w-64 whitespace-normal break-words">
        {[item.locality, item.cityName, item.stateCode, item.countryCode].filter(Boolean).join(", ")}
      </TableCell>
      <TableCell className="whitespace-normal">
        {t("submittedAt", { date: new Date(item.submittedAt).toLocaleString(locale) })}
      </TableCell>
      <TableCell>
        <Badge variant={item.status === "PENDING_REVIEW" ? "secondary" : "outline"}>
          {t(`statuses.${item.status}`)}
        </Badge>
      </TableCell>
      <TableCell>
        <Link
          href={`/admin/listings/${item.id}`}
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("openReview")}
          <ArrowUpRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </TableCell>
    </TableRow>
  );
}

function Pagination({
  page,
  hasMore,
  isPending,
  onPageChange,
}: {
  page: number;
  hasMore: boolean;
  isPending: boolean;
  onPageChange: (page: number) => void;
}) {
  const t = useTranslations("AdminListings");

  return (
    <div className="space-y-2">
      <nav aria-label={t("paginationLabel")} className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1 || isPending}
          onClick={() => onPageChange(page - 1)}
        >
          {t("previousPage")}
        </Button>
        <span className="text-sm text-muted-foreground">{t("pageNumber", { page })}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasMore || page >= maximumPage || isPending}
          onClick={() => onPageChange(page + 1)}
        >
          {t("nextPage")}
        </Button>
      </nav>
      {hasMore && page >= maximumPage && <p className="text-xs text-muted-foreground">{t("pageLimit")}</p>}
    </div>
  );
}

function LoadingRows() {
  const t = useTranslations("AdminListings");
  return (
    <div role="status" aria-label={t("loadingQueue")} className="space-y-3">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTranslations("AdminListings");
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function errorTranslationKey(error: unknown): "permissionRequired" | "queueLoadFailed" {
  if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
    return "permissionRequired";
  }
  return "queueLoadFailed";
}

function parseStatusFilter(value: string): QueueStatus | "ALL" {
  if (value === "ALL" || value === "PENDING_REVIEW" || value === "UNDER_REVIEW") return value;
  throw new Error("Unsupported listing moderation filter.");
}
