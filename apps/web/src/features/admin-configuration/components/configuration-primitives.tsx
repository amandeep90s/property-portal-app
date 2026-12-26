"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { ApiClientError } from "@repo/api-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

const maximumPage = 10_000;

type PaginatedResponse = { items: unknown[]; hasMore: boolean };
export type FormNoticeKey = "permissionRequired" | "saveFailed" | "loadFailed";

export function CatalogPanel<T extends PaginatedResponse>({
  title,
  description,
  query,
  page,
  onPageChange,
  emptyMessage,
  loadingMessage,
  paginationLabel,
  saved = false,
  children,
}: Readonly<{
  title: string;
  description: string;
  query: UseQueryResult<T>;
  page: number;
  onPageChange: (page: number) => void;
  emptyMessage: string;
  loadingMessage: string;
  paginationLabel: string;
  saved?: boolean;
  children: ReactNode;
}>) {
  const t = useTranslations("AdminConfiguration");

  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="border-b border-border/70 bg-muted/20">
        <CardTitle className="font-heading text-xl font-medium tracking-tight">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
        {saved && <FormFeedback error={null} saved />}
        {children}
        {query.isPending && <LoadingRows label={loadingMessage} />}
        {query.isError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{t(errorTranslationKey(query.error, "loadFailed"))}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{emptyMessage}</p>
        )}
        {query.data && (
          <CatalogPagination
            page={page}
            hasMore={query.data.hasMore}
            isPending={query.isFetching}
            onPageChange={onPageChange}
            label={paginationLabel}
          />
        )}
      </CardContent>
    </Card>
  );
}

export function CatalogPagination({
  page,
  hasMore,
  isPending,
  onPageChange,
  label,
}: Readonly<{
  page: number;
  hasMore: boolean;
  isPending: boolean;
  onPageChange: (page: number) => void;
  label: string;
}>) {
  const t = useTranslations("AdminConfiguration");
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3">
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
  );
}

export function LoadingRows({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}

export function TextField({
  id,
  label,
  error,
  children,
}: Readonly<{
  id: string;
  label: string;
  error?: { message?: string };
  children: ReactNode;
}>) {
  const t = useTranslations("AdminConfiguration");
  return (
    <div className="grid min-w-0 gap-1.5 text-sm font-medium">
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <span id={`${id}-error`} className="text-xs text-destructive">
          {t("invalidField")}
        </span>
      )}
    </div>
  );
}

export function ActiveCheckbox({
  id,
  label,
  checked,
  onChange,
}: Readonly<{
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}>) {
  return (
    <label htmlFor={id} className="inline-flex min-h-9 items-center gap-2 text-sm">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      {label}
    </label>
  );
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  const t = useTranslations("AdminConfiguration");
  return <Badge variant={isActive ? "secondary" : "outline"}>{t(isActive ? "active" : "inactive")}</Badge>;
}

export function FormFeedback({ error, saved }: { error: unknown; saved: boolean }) {
  const t = useTranslations("AdminConfiguration");
  if (error) {
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription>{t(errorTranslationKey(error, "saveFailed"))}</AlertDescription>
      </Alert>
    );
  }
  if (saved) {
    return (
      <Alert role="status">
        <AlertDescription>{t("saved")}</AlertDescription>
      </Alert>
    );
  }
  return null;
}

export function FormActions({
  isPending,
  submitLabel,
  onCancel,
}: Readonly<{ isPending: boolean; submitLabel: string; onCancel?: () => void }>) {
  const t = useTranslations("AdminConfiguration");
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={isPending}>
        {isPending ? t("saving") : submitLabel}
      </Button>
      {onCancel && (
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          {t("cancel")}
        </Button>
      )}
    </div>
  );
}

function errorTranslationKey(error: unknown, fallback: "loadFailed" | "saveFailed"): FormNoticeKey {
  if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
    return "permissionRequired";
  }
  return fallback;
}
