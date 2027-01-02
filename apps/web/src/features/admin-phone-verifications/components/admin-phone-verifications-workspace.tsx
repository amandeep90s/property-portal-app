"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, Search, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminPhoneVerificationListItem, PhoneVerificationRequestStatus } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { adminPhoneVerificationsApi } from "../lib/admin-phone-verifications-api";

type StatusFilter = "ALL" | PhoneVerificationRequestStatus;

const STATUS_FILTERS: readonly StatusFilter[] = ["PENDING", "VERIFIED", "REJECTED", "CANCELLED", "ALL"];

function formatDate(iso: string | null, locale: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function requestStatusVariant(
  status: PhoneVerificationRequestStatus,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "VERIFIED":
      return "default";
    case "PENDING":
      return "secondary";
    case "REJECTED":
      return "destructive";
    case "CANCELLED":
    default:
      return "outline";
  }
}

export function AdminPhoneVerificationsWorkspace() {
  const t = useTranslations("AdminPhoneVerifications");
  const locale = useLocale();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [confirmRejectOpen, setConfirmRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ["admin-phone-verifications", statusFilter, appliedSearch, page],
    queryFn: () =>
      adminPhoneVerificationsApi.list({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        q: appliedSearch || undefined,
        page,
        pageSize,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ["admin-phone-verification-detail", selectedId],
    queryFn: () => adminPhoneVerificationsApi.getDetail(selectedId!),
    enabled: Boolean(selectedId),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => adminPhoneVerificationsApi.approve(id),
    onSuccess: async () => {
      setConfirmApproveOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-phone-verifications"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-phone-verification-detail", selectedId] }),
      ]);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => adminPhoneVerificationsApi.reject(id, reason),
    onSuccess: async () => {
      setConfirmRejectOpen(false);
      setRejectionReason("");
      setRejectionError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-phone-verifications"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-phone-verification-detail", selectedId] }),
      ]);
    },
  });

  function handleSearchSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleApproveConfirm() {
    if (!selectedId) return;
    approveMutation.mutate(selectedId);
  }

  function handleRejectConfirm() {
    if (!selectedId) return;
    const trimmed = rejectionReason.trim();
    if (trimmed.length < 3) {
      setRejectionError(t("rejectionReasonRequired"));
      return;
    }
    setRejectionError(null);
    rejectMutation.mutate({ id: selectedId, reason: trimmed });
  }

  const decisionError =
    approveMutation.error instanceof ApiClientError
      ? approveMutation.error.message
      : rejectMutation.error instanceof ApiClientError
        ? rejectMutation.error.message
        : approveMutation.isError || rejectMutation.isError
          ? t("actionFailed")
          : null;

  return (
    <div className="space-y-4">
      <Card className="rounded-xl border-border/70 bg-card shadow-none">
        <CardContent className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("statusFilterLabel")}>
            {STATUS_FILTERS.map((filter) => (
              <Button
                key={filter}
                type="button"
                size="sm"
                variant={statusFilter === filter ? "default" : "outline"}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
              >
                {t(`filters.${filter}`)}
              </Button>
            ))}
          </div>

          <form method="post" onSubmit={handleSearchSubmit} className="flex w-full gap-2 lg:w-auto lg:min-w-80">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={t("searchPlaceholder")}
                className="pl-9"
                aria-label={t("searchLabel")}
              />
            </div>
            <Button type="submit" variant="secondary">
              {t("searchButton")}
            </Button>
            {appliedSearch && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setSearchInput("");
                  setAppliedSearch("");
                  setPage(1);
                }}
              >
                {t("clearSearch")}
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {listQuery.isPending ? (
        <Card className="rounded-xl border-border/70 bg-card shadow-none">
          <CardContent className="space-y-3 p-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ) : listQuery.isError ? (
        <Alert variant="destructive">
          <TriangleAlert className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("loadFailed")}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void listQuery.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      ) : listQuery.data.items.length === 0 ? (
        <Card className="rounded-xl border-border/70 bg-card shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <Phone className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium">{t("emptyTitle")}</p>
            <p className="text-sm text-muted-foreground">{t("emptyDescription")}</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-xl border-border/70 bg-card shadow-none">
          <CardContent className="p-0">
            <Table className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.user")}</TableHead>
                  <TableHead>{t("columns.mobile")}</TableHead>
                  <TableHead>{t("columns.accountType")}</TableHead>
                  <TableHead>{t("columns.previousStatus")}</TableHead>
                  <TableHead>{t("columns.status")}</TableHead>
                  <TableHead>{t("columns.submittedAt")}</TableHead>
                  <TableHead className="text-right">{t("columns.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {listQuery.data.items.map((item: AdminPhoneVerificationListItem) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="space-y-0.5">
                        <div className="font-medium">{item.userName ?? t("unnamedUser")}</div>
                        <div className="text-xs text-muted-foreground">{item.userEmail ?? "—"}</div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{item.phoneNumberNormalized}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {item.accountTypes.map((type) => (
                          <Badge key={type} variant="outline" className="text-xs">
                            {t(`accountTypes.${type}`)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {t(`previousStatus.${item.previousStatus}`)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={requestStatusVariant(item.status)}>{t(`requestStatus.${item.status}`)}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(item.createdAt, locale)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          approveMutation.reset();
                          rejectMutation.reset();
                          setSelectedId(item.id);
                        }}
                      >
                        {t("reviewButton")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <nav
              aria-label={t("paginationLabel")}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-4 py-3"
            >
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={page <= 1 || listQuery.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t("previousPage")}
              </Button>
              <span className="text-sm text-muted-foreground">{t("pageLabel", { page })}</span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!listQuery.data.hasMore || listQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                {t("nextPage")}
              </Button>
            </nav>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={Boolean(selectedId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setConfirmApproveOpen(false);
            setConfirmRejectOpen(false);
            setRejectionReason("");
            setRejectionError(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("detailTitle")}</DialogTitle>
            <DialogDescription>{t("detailDescription")}</DialogDescription>
          </DialogHeader>

          {detailQuery.isPending ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : detailQuery.isError ? (
            <Alert variant="destructive">
              <TriangleAlert className="size-4" aria-hidden="true" />
              <AlertDescription>{t("detailLoadFailed")}</AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-5">
              <dl className="grid gap-3 rounded-lg border border-border/70 bg-muted/20 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.user")}</dt>
                  <dd className="text-sm font-medium">{detailQuery.data.userName ?? t("unnamedUser")}</dd>
                  <dd className="text-xs text-muted-foreground">{detailQuery.data.userEmail ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.mobile")}</dt>
                  <dd className="font-mono text-sm font-medium">{detailQuery.data.phoneNumberNormalized}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.accountType")}</dt>
                  <dd className="mt-1 flex flex-wrap gap-1">
                    {detailQuery.data.accountTypes.map((type) => (
                      <Badge key={type} variant="outline" className="text-xs">
                        {t(`accountTypes.${type}`)}
                      </Badge>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.previousStatus")}</dt>
                  <dd className="mt-1">
                    <Badge variant="outline">{t(`previousStatus.${detailQuery.data.previousStatus}`)}</Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.status")}</dt>
                  <dd className="mt-1">
                    <Badge variant={requestStatusVariant(detailQuery.data.status)}>
                      {t(`requestStatus.${detailQuery.data.status}`)}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("columns.submittedAt")}</dt>
                  <dd className="text-sm">{formatDate(detailQuery.data.createdAt, locale)}</dd>
                </div>
                {detailQuery.data.reviewedAt && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-muted-foreground">{t("reviewedByLabel")}</dt>
                    <dd className="text-sm">
                      {detailQuery.data.reviewedByEmail ?? "—"} · {formatDate(detailQuery.data.reviewedAt, locale)}
                    </dd>
                  </div>
                )}
                {detailQuery.data.rejectionReason && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-destructive">{t("rejectionReasonLabel")}</dt>
                    <dd className="text-sm text-destructive">{detailQuery.data.rejectionReason}</dd>
                  </div>
                )}
              </dl>

              {decisionError && (
                <Alert variant="destructive">
                  <TriangleAlert className="size-4" aria-hidden="true" />
                  <AlertDescription>{decisionError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <h4 className="text-sm font-medium">{t("historyTitle")}</h4>
                <div className="max-h-56 divide-y divide-border/70 overflow-y-auto rounded-lg border border-border/70">
                  {detailQuery.data.history.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-medium">{entry.phoneNumberNormalized}</span>
                          <Badge variant={requestStatusVariant(entry.status)} className="text-xs">
                            {t(`requestStatus.${entry.status}`)}
                          </Badge>
                        </div>
                        {entry.rejectionReason && <p className="text-xs text-destructive">{entry.rejectionReason}</p>}
                      </div>
                      <span className="text-xs text-muted-foreground">{formatDate(entry.createdAt, locale)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            {detailQuery.data?.status === "PENDING" && (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  onClick={() => {
                    setRejectionReason("");
                    setRejectionError(null);
                    setConfirmRejectOpen(true);
                  }}
                >
                  {t("rejectButton")}
                </Button>
                <Button
                  type="button"
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  onClick={() => setConfirmApproveOpen(true)}
                >
                  {t("approveButton")}
                </Button>
              </>
            )}
            <Button type="button" variant="outline" onClick={() => setSelectedId(null)}>
              {t("closeButton")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmApproveOpen} onOpenChange={setConfirmApproveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("approveConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("approveConfirmDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={approveMutation.isPending}>{t("cancelAction")}</AlertDialogCancel>
            <AlertDialogAction disabled={approveMutation.isPending} onClick={handleApproveConfirm}>
              {approveMutation.isPending ? t("approving") : t("confirmApproveButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmRejectOpen} onOpenChange={setConfirmRejectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("rejectConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("rejectConfirmDescription")}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <label htmlFor="admin-phone-reject-reason" className="text-sm font-medium">
              {t("rejectionReasonLabel")}
            </label>
            <Textarea
              id="admin-phone-reject-reason"
              value={rejectionReason}
              onChange={(event) => {
                setRejectionReason(event.target.value);
                if (rejectionError) setRejectionError(null);
              }}
              placeholder={t("rejectionReasonPlaceholder")}
              rows={3}
            />
            {rejectionError && <p className="text-xs text-destructive">{rejectionError}</p>}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rejectMutation.isPending}>{t("cancelAction")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={rejectMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                handleRejectConfirm();
              }}
            >
              {rejectMutation.isPending ? t("rejecting") : t("confirmRejectButton")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
