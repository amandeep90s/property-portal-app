"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminPrivacyRequestListResponse,
  AdminPrivacyRequestPatch,
  AdminPrivacyRequestQuery,
  AdminUserListResponse,
} from "@repo/contracts";
import { adminPrivacyRequestPatchSchema, privacyRequestStatusSchema } from "@repo/contracts";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import type { UseQueryResult } from "@tanstack/react-query";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { adminSupportApi } from "../lib/admin-support-api";

const pageSize = 20;
const maximumPage = 10_000;
type AdminPrivacyRequestStatus = NonNullable<AdminPrivacyRequestQuery["status"]>;
type AdminPrivacyRequest = AdminPrivacyRequestListResponse["items"][number];
const terminalStatuses = new Set<AdminPrivacyRequestStatus>(["COMPLETED", "REJECTED"]);

export function AdminSupportWorkspace() {
  const [userPage, setUserPage] = useState(1);
  const [requestPage, setRequestPage] = useState(1);
  const [requestStatus, setRequestStatus] = useState<AdminPrivacyRequestStatus | "ALL">("ALL");
  const usersQuery = useQuery({
    queryKey: ["admin-support", "users", userPage],
    queryFn: () => adminSupportApi.getUsers({ page: userPage, pageSize }),
    gcTime: 0,
    retry: false,
  });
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
    <div className="grid min-w-0 gap-6 xl:grid-cols-2">
      <UserAccountsPanel page={userPage} onPageChange={setUserPage} query={usersQuery} />
      <PrivacyRequestsPanel
        page={requestPage}
        onPageChange={setRequestPage}
        status={requestStatus}
        onStatusChange={(status) => {
          setRequestStatus(status);
          setRequestPage(1);
        }}
        query={requestsQuery}
      />
    </div>
  );
}

function UserAccountsPanel({
  page,
  onPageChange,
  query,
}: {
  page: number;
  onPageChange: (page: number) => void;
  query: UseQueryResult<AdminUserListResponse>;
}) {
  const t = useTranslations("AdminSupport");
  const locale = useLocale();

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader>
        <CardTitle>{t("usersTitle")}</CardTitle>
        <CardDescription>{t("usersDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>{t("userStatusMigrationNotice")}</AlertDescription>
        </Alert>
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
        {query.data && query.data.items.length > 0 && (
          <>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {query.data.items.map((user) => (
                <UserAccountRow key={user.id} user={user} locale={locale} />
              ))}
            </ul>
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

function UserAccountRow({ user, locale }: { user: AdminUserListResponse["items"][number]; locale: string }) {
  const t = useTranslations("AdminSupport");

  return (
    <li className="flex min-w-0 flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="break-all font-medium">{user.email ?? t("noEmail")}</p>
        <p className="break-all text-xs text-muted-foreground">
          {user.username ? `@${user.username}` : t("noUsername")}
        </p>
        <p className="text-xs text-muted-foreground">
          {t("userCreatedAt", { date: new Date(user.createdAt).toLocaleDateString(locale) })}
        </p>
      </div>
      <Badge variant={user.status === "SUSPENDED" ? "destructive" : "outline"} className="w-fit shrink-0">
        {t(`userStatuses.${user.status}`)}
      </Badge>
    </li>
  );
}

function PrivacyRequestsPanel({
  page,
  onPageChange,
  status,
  onStatusChange,
  query,
}: {
  page: number;
  onPageChange: (page: number) => void;
  status: AdminPrivacyRequestStatus | "ALL";
  onStatusChange: (status: AdminPrivacyRequestStatus | "ALL") => void;
  query: UseQueryResult<AdminPrivacyRequestListResponse>;
}) {
  const t = useTranslations("AdminSupport");
  const requestT = useTranslations("PrivacyRequests");
  const locale = useLocale();

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("privacyRequestsTitle")}</CardTitle>
          <CardDescription>{t("privacyRequestsDescription")}</CardDescription>
        </div>
        <label className="grid gap-1 text-sm font-medium">
          <span>{t("filterByStatus")}</span>
          <NativeSelect
            aria-label={t("filterByStatus")}
            value={status}
            onChange={(event) => onStatusChange(parseStatusFilter(event.target.value))}
            className="w-full sm:w-48"
          >
            <NativeSelectOption value="ALL">{t("allStatuses")}</NativeSelectOption>
            {(["OPEN", "IN_REVIEW", "COMPLETED", "REJECTED"] as const).map((value) => (
              <NativeSelectOption key={value} value={value}>
                {requestT(`statuses.${value}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </CardHeader>
      <CardContent className="space-y-4">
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
            <ul className="space-y-3">
              {query.data.items.map((request) => (
                <PrivacyRequestRow
                  key={`${request.id}-${request.status}`}
                  request={request}
                  locale={locale}
                  requestTypeLabel={requestT(`types.${request.requestType}`)}
                  statusLabel={requestT(`statuses.${request.status}`)}
                />
              ))}
            </ul>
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
          </>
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
}: {
  request: AdminPrivacyRequest;
  locale: string;
  requestTypeLabel: string;
  statusLabel: string;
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
  const selectedStatus = useWatch({ control: form.control, name: "status" });
  const mutation = useMutation({
    mutationFn: (input: AdminPrivacyRequestPatch) => adminSupportApi.updatePrivacyRequest(request.id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-support", "privacy-requests"] }),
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
    <li className="min-w-0 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-semibold">{requestTypeLabel}</h3>
          <p className="text-xs text-muted-foreground">
            {t("userReference", { id: request.userId ?? t("unknownUser") })}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("requestCreatedAt", { date: new Date(request.createdAt).toLocaleString(locale) })}
          </p>
        </div>
        <Badge variant={terminalStatuses.has(request.status) ? "outline" : "secondary"}>{statusLabel}</Badge>
      </div>
      {allowedStatuses.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("requestResolvedAt", {
            date: request.resolvedAt ? new Date(request.resolvedAt).toLocaleString(locale) : t("dateUnavailable"),
          })}
        </p>
      ) : (
        <form noValidate onSubmit={form.handleSubmit(submit)} className="mt-4 space-y-3 border-t border-border pt-4">
          <label htmlFor={`privacy-status-${request.id}`} className="grid gap-1 text-sm font-medium">
            <span>{t("nextStatus")}</span>
            <NativeSelect
              id={`privacy-status-${request.id}`}
              value={selectedStatus}
              onChange={(event) =>
                form.setValue("status", adminPrivacyRequestPatchSchema.shape.status.parse(event.target.value))
              }
              disabled={mutation.isPending}
              className="w-full"
            >
              {allowedStatuses.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {requestT(`statuses.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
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

function parseStatusFilter(value: string): AdminPrivacyRequestStatus | "ALL" {
  return value === "ALL" ? value : privacyRequestStatusSchema.parse(value);
}
