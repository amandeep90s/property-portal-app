"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import type {
  AdminPrivacyRequestListResponse,
  AdminPrivacyRequestPatch,
  AdminPrivacyRequestQuery,
  AdminUserListResponse,
  AdminUserStatusPatch,
} from "@repo/contracts";
import { adminPrivacyRequestPatchSchema, adminUserStatusPatchSchema } from "@repo/contracts";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { adminSupportApi } from "../lib/admin-support-api";
import { parsePrivacyQueueFilter } from "../lib/privacy-queue-filter";
import { userStatusTransition } from "../lib/user-status-transition";

const pageSize = 20;
const maximumPage = 10_000;
type AdminPrivacyRequestStatus = NonNullable<AdminPrivacyRequestQuery["status"]>;
type AdminPrivacyRequest = AdminPrivacyRequestListResponse["items"][number];
const terminalStatuses = new Set<AdminPrivacyRequestStatus>(["COMPLETED", "REJECTED"]);

export function AdminSupportWorkspace({ section }: { section: "users" | "privacy" }) {
  return section === "users" ? <UserAccountsWorkspace /> : <PrivacyRequestsWorkspace />;
}

function UserAccountsWorkspace() {
  const [userPage, setUserPage] = useState(1);
  const [saved, setSaved] = useState(false);
  const usersQuery = useQuery({
    queryKey: ["admin-support", "users", userPage],
    queryFn: () => adminSupportApi.getUsers({ page: userPage, pageSize }),
    gcTime: 0,
    retry: false,
  });
  return (
    <UserAccountsPanel
      page={userPage}
      onPageChange={(page) => {
        setUserPage(page);
        setSaved(false);
      }}
      saved={saved}
      onStart={() => setSaved(false)}
      onSaved={() => setSaved(true)}
      query={usersQuery}
    />
  );
}

function PrivacyRequestsWorkspace() {
  const [requestPage, setRequestPage] = useState(1);
  const [requestStatus, setRequestStatus] = useState<AdminPrivacyRequestStatus | "ALL">("ALL");
  const [saved, setSaved] = useState(false);
  const requestsQuery = useQuery({
    queryKey: ["admin-support", "privacy-requests", requestStatus, requestPage],
    queryFn: () =>
      adminSupportApi.getPrivacyRequests({
        page: requestPage,
        pageSize,
        ...(requestStatus === "ALL" ? {} : { status: requestStatus }),
      }),
    gcTime: 0,
    retry: false,
  });

  return (
    <PrivacyRequestsPanel
      page={requestPage}
      onPageChange={(page) => {
        setRequestPage(page);
        setSaved(false);
      }}
      status={requestStatus}
      onStatusChange={(status) => {
        setRequestStatus(status);
        setRequestPage(1);
        setSaved(false);
      }}
      saved={saved}
      onSaved={() => setSaved(true)}
      query={requestsQuery}
    />
  );
}

function UserAccountsPanel({
  page,
  onPageChange,
  query,
  saved,
  onStart,
  onSaved,
}: {
  page: number;
  onPageChange: (page: number) => void;
  query: UseQueryResult<AdminUserListResponse>;
  saved: boolean;
  onStart: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("AdminSupport");
  const locale = useLocale();

  return (
    <Card className="min-w-0 border-border/70 bg-card shadow-none">
      <CardHeader>
        <CardTitle>{t("usersTitle")}</CardTitle>
        <CardDescription>{t("usersDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {saved && (
          <Alert role="status">
            <AlertDescription>{t("userStatusSaved")}</AlertDescription>
          </Alert>
        )}
        {query.isPending && <LoadingRows label={t("loadingUsers")} />}
        {query.isError && (
          <LoadError
            message={errorMessage(query.error, t("usersLoadFailed"), t("permissionRequired"))}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{t("usersEmpty")}</p>
        )}
        {query.data && (
          <>
            {query.data.items.length > 0 && (
              <div className="overflow-hidden rounded-lg border border-border/70">
                <Table className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">{t("accountColumn")}</TableHead>
                      <TableHead scope="col">{t("statusColumn")}</TableHead>
                      <TableHead scope="col">{t("createdColumn")}</TableHead>
                      <TableHead scope="col">{t("actionsColumn")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {query.data.items.map((user) => (
                      <UserAccountRow key={user.id} user={user} locale={locale} onStart={onStart} onSaved={onSaved} />
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            <Pagination
              page={page}
              hasMore={query.data.hasMore}
              isPending={query.isFetching}
              onPageChange={onPageChange}
              previousLabel={t("previousPage")}
              nextLabel={t("nextPage")}
              pageLabel={t("pageNumber", { page })}
              pageLimitLabel={t("pageLimit")}
              navigationLabel={t("usersPagination")}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function UserAccountRow({
  user,
  locale,
  onStart,
  onSaved,
}: {
  user: AdminUserListResponse["items"][number];
  locale: string;
  onStart: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("AdminSupport");
  const nextStatus = userStatusTransition(user.status);

  return (
    <TableRow>
      <TableCell className="min-w-48 whitespace-normal">
        <p className="break-all font-medium">{user.email ?? t("noEmail")}</p>
        <p className="break-all text-xs text-muted-foreground">
          {user.username ? `@${user.username}` : t("noUsername")}
        </p>
      </TableCell>
      <TableCell>
        <Badge variant={user.status === "SUSPENDED" ? "destructive" : "outline"}>
          {t(`userStatuses.${user.status}`)}
        </Badge>
      </TableCell>
      <TableCell>{new Date(user.createdAt).toLocaleDateString(locale)}</TableCell>
      <TableCell>
        {nextStatus && user.canChangeStatus ? (
          <UserStatusDialog user={user} status={nextStatus} onStart={onStart} onSaved={onSaved} />
        ) : (
          <span className="text-sm text-muted-foreground">{t("statusChangeUnavailable")}</span>
        )}
      </TableCell>
    </TableRow>
  );
}

function UserStatusDialog({
  user,
  status,
  onStart,
  onSaved,
}: {
  user: AdminUserListResponse["items"][number];
  status: AdminUserStatusPatch["status"];
  onStart: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("AdminSupport");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const form = useForm<Pick<AdminUserStatusPatch, "reason">>({ defaultValues: { reason: "" } });
  const mutation = useMutation({
    mutationFn: (patch: AdminUserStatusPatch) => adminSupportApi.updateUserStatus(user.id, patch),
    onSuccess: async () => {
      onSaved();
      setOpen(false);
      form.reset();
      await queryClient.invalidateQueries({ queryKey: ["admin-support", "users"] });
    },
  });

  function submit(values: Pick<AdminUserStatusPatch, "reason">) {
    form.clearErrors();
    const parsed = adminUserStatusPatchSchema.safeParse({ status, reason: values.reason });
    if (!parsed.success) {
      form.setError("reason", { message: t("reasonRequired") });
      return;
    }
    mutation.mutate(parsed.data);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        setOpen(next);
        if (next) onStart();
        if (!next) {
          form.reset();
          mutation.reset();
        }
      }}
    >
      <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>
        {status === "SUSPENDED" ? t("suspendUser") : t("reactivateUser")}
        <span className="sr-only"> {user.email ?? user.id}</span>
      </DialogTrigger>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{status === "SUSPENDED" ? t("suspendUser") : t("reactivateUser")}</DialogTitle>
          <DialogDescription>
            {status === "SUSPENDED"
              ? t("suspendDescription", { user: user.email ?? user.id })
              : t("reactivateDescription", { user: user.email ?? user.id })}
          </DialogDescription>
        </DialogHeader>
        <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
          <label htmlFor={`user-reason-${user.id}`} className="grid gap-1 text-sm font-medium">
            <span>{t("decisionReason")}</span>
            <Textarea
              id={`user-reason-${user.id}`}
              maxLength={500}
              rows={3}
              disabled={mutation.isPending}
              aria-invalid={Boolean(form.formState.errors.reason)}
              aria-describedby={form.formState.errors.reason ? `user-reason-error-${user.id}` : undefined}
              {...form.register("reason")}
            />
          </label>
          {form.formState.errors.reason && (
            <p id={`user-reason-error-${user.id}`} className="text-sm text-destructive" role="alert">
              {form.formState.errors.reason.message}
            </p>
          )}
          {mutation.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>
                {errorMessage(mutation.error, t("userStatusUpdateFailed"), t("permissionRequired"))}
              </AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={mutation.isPending}
              variant={status === "SUSPENDED" ? "destructive" : "default"}
            >
              {mutation.isPending ? t("updating") : status === "SUSPENDED" ? t("suspendUser") : t("reactivateUser")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => {
                setOpen(false);
                form.reset();
                mutation.reset();
              }}
            >
              {t("cancel")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PrivacyRequestsPanel({
  page,
  onPageChange,
  status,
  onStatusChange,
  query,
  saved,
  onSaved,
}: {
  page: number;
  onPageChange: (page: number) => void;
  status: AdminPrivacyRequestStatus | "ALL";
  onStatusChange: (status: AdminPrivacyRequestStatus | "ALL") => void;
  query: UseQueryResult<AdminPrivacyRequestListResponse>;
  saved: boolean;
  onSaved: () => void;
}) {
  const t = useTranslations("AdminSupport");
  const requestT = useTranslations("PrivacyRequests");
  const locale = useLocale();
  const comboT = useTranslations("Combobox");
  const statusOptions = [
    { value: "ALL", label: t("allStatuses") },
    ...(["OPEN", "IN_REVIEW", "COMPLETED", "REJECTED"] as const).map((value) => ({
      value,
      label: requestT(`statuses.${value}`),
    })),
  ];

  return (
    <Card className="min-w-0 border-border/70 bg-card shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("privacyRequestsTitle")}</CardTitle>
          <CardDescription>{t("privacyRequestsDescription")}</CardDescription>
        </div>
        <div className="grid gap-1 text-sm font-medium">
          <label htmlFor="admin-privacy-status-filter">{t("filterByStatus")}</label>
          <Combobox<{ value: string; label: string }>
            items={statusOptions}
            value={statusOptions.find((option) => option.value === status) ?? null}
            onValueChange={(option) => onStatusChange(parsePrivacyQueueFilter(option?.value ?? ""))}
            itemToStringLabel={(option) => option.label}
            isItemEqualToValue={(left, right) => left.value === right.value}
          >
            <ComboboxInput id="admin-privacy-status-filter" className="w-full sm:w-48" showClear />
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
      <CardContent className="space-y-4">
        {saved && (
          <Alert role="status">
            <AlertDescription>{t("requestSaved")}</AlertDescription>
          </Alert>
        )}
        {query.isPending && <LoadingRows label={t("loadingPrivacyRequests")} />}
        {query.isError && (
          <LoadError
            message={errorMessage(query.error, t("privacyRequestsLoadFailed"), t("permissionRequired"))}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">
            {t("privacyRequestsEmpty")}
          </p>
        )}
        {query.data && query.data.items.length > 0 && (
          <>
            <ul className="divide-y divide-border/70 border-y border-border/70">
              {query.data.items.map((request) => (
                <PrivacyRequestRow
                  key={`${request.id}-${request.status}`}
                  request={request}
                  locale={locale}
                  requestTypeLabel={requestT(`types.${request.requestType}`)}
                  statusLabel={requestT(`statuses.${request.status}`)}
                  onSaved={onSaved}
                />
              ))}
            </ul>
          </>
        )}
        {query.data && (
          <Pagination
            page={page}
            hasMore={query.data.hasMore}
            isPending={query.isFetching}
            onPageChange={onPageChange}
            previousLabel={t("previousPage")}
            nextLabel={t("nextPage")}
            pageLabel={t("pageNumber", { page })}
            pageLimitLabel={t("pageLimit")}
            navigationLabel={t("requestsPagination")}
          />
        )}
      </CardContent>
    </Card>
  );
}

function PrivacyRequestRow({
  request,
  locale,
  requestTypeLabel,
  statusLabel,
  onSaved,
}: {
  request: AdminPrivacyRequest;
  locale: string;
  requestTypeLabel: string;
  statusLabel: string;
  onSaved: () => void;
}) {
  const t = useTranslations("AdminSupport");
  const requestT = useTranslations("PrivacyRequests");
  const queryClient = useQueryClient();
  const allowedStatuses: AdminPrivacyRequestPatch["status"][] =
    request.status === "OPEN"
      ? ["IN_REVIEW", "COMPLETED", "REJECTED"]
      : request.status === "IN_REVIEW"
        ? ["COMPLETED", "REJECTED"]
        : [];
  const form = useForm<AdminPrivacyRequestPatch>({
    defaultValues: {
      status: allowedStatuses[0] ?? "COMPLETED",
      reason: "",
    },
  });
  const comboT = useTranslations("Combobox");
  const mutation = useMutation({
    mutationFn: (input: AdminPrivacyRequestPatch) => adminSupportApi.updatePrivacyRequest(request.id, input),
    onSuccess: async () => {
      onSaved();
      await queryClient.invalidateQueries({ queryKey: ["admin-support", "privacy-requests"] });
    },
  });

  function submit(values: AdminPrivacyRequestPatch) {
    mutation.reset();
    form.clearErrors();
    const parsed = adminPrivacyRequestPatchSchema.safeParse(values);
    if (!parsed.success) {
      form.setError("reason", { message: t("reasonRequired") });
      return;
    }
    mutation.mutate(parsed.data);
  }

  return (
    <li className="min-w-0 py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="font-heading text-lg font-medium tracking-tight">{requestTypeLabel}</h3>
          <p className="break-all text-xs text-muted-foreground">
            {t("userReference", { id: request.userId ?? t("unknownUser") })}
          </p>
        </div>
        <Badge variant={terminalStatuses.has(request.status) ? "outline" : "secondary"}>{statusLabel}</Badge>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {t("requestCreatedAt", { date: new Date(request.createdAt).toLocaleString(locale) })}
      </p>
      {request.details && (
        <div className="mt-4 border-l-2 border-border pl-4 text-sm leading-6">
          <p className="mb-1 font-medium text-foreground">{t("requestDetails")}</p>
          <p className="whitespace-pre-wrap text-muted-foreground">{request.details}</p>
        </div>
      )}
      {allowedStatuses.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("requestResolvedAt", {
            date: request.resolvedAt ? new Date(request.resolvedAt).toLocaleString(locale) : t("dateUnavailable"),
          })}
        </p>
      ) : (
        <form
          method="post"
          noValidate
          onSubmit={form.handleSubmit(submit)}
          className="mt-5 space-y-3 border-t border-border/70 pt-4"
        >
          <FormCombobox
            control={form.control}
            name="status"
            label={t("nextStatus")}
            options={allowedStatuses.map((value) => ({ value, label: requestT(`statuses.${value}`) }))}
            placeholder={t("nextStatus")}
            emptyMessage={comboT("noOptions")}
            disabled={mutation.isPending}
          />
          <label htmlFor={`privacy-reason-${request.id}`} className="grid gap-1 text-sm font-medium">
            <span>{t("decisionReason")}</span>
            <Textarea
              id={`privacy-reason-${request.id}`}
              maxLength={500}
              rows={2}
              disabled={mutation.isPending}
              aria-invalid={Boolean(form.formState.errors.reason)}
              aria-describedby={form.formState.errors.reason ? `privacy-reason-error-${request.id}` : undefined}
              {...form.register("reason")}
            />
          </label>
          {form.formState.errors.reason && (
            <p id={`privacy-reason-error-${request.id}`} className="text-sm text-destructive" role="alert">
              {form.formState.errors.reason.message}
            </p>
          )}
          {mutation.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("updateFailed")}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" size="sm" disabled={mutation.isPending}>
            {mutation.isPending ? t("updating") : t("updateRequest")}
          </Button>
        </form>
      )}
    </li>
  );
}

function Pagination({
  page,
  hasMore,
  isPending,
  onPageChange,
  previousLabel,
  nextLabel,
  pageLabel,
  pageLimitLabel,
  navigationLabel,
}: {
  page: number;
  hasMore: boolean;
  isPending: boolean;
  onPageChange: (page: number) => void;
  previousLabel: string;
  nextLabel: string;
  pageLabel: string;
  pageLimitLabel: string;
  navigationLabel: string;
}) {
  return (
    <div className="space-y-2">
      <nav aria-label={navigationLabel} className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1 || isPending}
          onClick={() => onPageChange(page - 1)}
        >
          {previousLabel}
        </Button>
        <span className="text-sm text-muted-foreground">{pageLabel}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasMore || page >= maximumPage || isPending}
          onClick={() => onPageChange(page + 1)}
        >
          {nextLabel}
        </Button>
      </nav>
      {hasMore && page >= maximumPage && <p className="text-xs text-muted-foreground">{pageLimitLabel}</p>}
    </div>
  );
}

function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTranslations("AdminSupport");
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

function errorMessage(error: unknown, fallback: string, permissionError: string) {
  if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
    return permissionError;
  }
  return fallback;
}
