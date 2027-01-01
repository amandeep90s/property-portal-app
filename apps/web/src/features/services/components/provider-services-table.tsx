"use client";

import { Archive, BriefcaseBusiness, Eye, Pencil, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import type { ProviderServiceResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatInrAmount } from "@/lib/format-inr";

type ProviderServicesTableProps = {
  items: ProviderServiceResponse[];
  isPending: boolean;
  isError: boolean;
  isLoaded: boolean;
  isFetching: boolean;
  hasMore: boolean;
  page: number;
  submitPending: boolean;
  submitDisabled: boolean;
  submitError: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onCreate: () => void;
  onView: (service: ProviderServiceResponse) => void;
  onEdit: (service: ProviderServiceResponse) => void;
  onSubmit: (service: ProviderServiceResponse) => void;
  onArchive: (service: ProviderServiceResponse) => void;
};

export function ProviderServicesTable({
  items,
  isPending,
  isError,
  isLoaded,
  isFetching,
  hasMore,
  page,
  submitPending,
  submitDisabled,
  submitError,
  onRetry,
  onPageChange,
  onCreate,
  onView,
  onEdit,
  onSubmit,
  onArchive,
}: ProviderServicesTableProps) {
  const t = useTranslations("Services");
  const locale = useLocale();

  return (
    <section className="min-w-0 space-y-4" aria-labelledby="provider-services-heading">
      <div className="space-y-1">
        <h2 id="provider-services-heading" className="text-xl font-semibold tracking-tight">
          {t("providerYourServices")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("providerServicesListDescription")}</p>
      </div>

      {isPending && (
        <div className="space-y-3" role="status" aria-label={t("loading")}>
          <div className="h-12 animate-pulse rounded-lg bg-muted/40" />
          <div className="h-16 animate-pulse rounded-lg bg-muted/40" />
          <div className="h-16 animate-pulse rounded-lg bg-muted/40" />
        </div>
      )}
      {isError && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("requestFailed")}</span>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {isLoaded && items.length === 0 && (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
          <span className="mb-4 grid size-12 place-items-center rounded-full bg-background text-muted-foreground ring-1 ring-border">
            <BriefcaseBusiness className="size-5" aria-hidden="true" />
          </span>
          <h3 className="font-medium">{t("providerServicesEmpty")}</h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{t("providerServicesEmptyHint")}</p>
          <Button type="button" variant="outline" className="mt-5" onClick={onCreate}>
            <Plus aria-hidden="true" />
            {t("createProviderService")}
          </Button>
        </div>
      )}
      {items.length > 0 && (
        <div className="flex justify-end">
          <Button type="button" onClick={onCreate} className="h-auto min-h-10 whitespace-normal">
            <Plus aria-hidden="true" />
            {t("createProviderService")}
          </Button>
        </div>
      )}
      {items.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table aria-label={t("providerYourServices")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
            <TableHeader>
              <TableRow>
                <TableHead>{t("providerServiceTitle")}</TableHead>
                <TableHead>{t("categoryFilter")}</TableHead>
                <TableHead>{t("providerStartingPrice")}</TableHead>
                <TableHead>{t("providerServiceAreas")}</TableHead>
                <TableHead>{t("providerStatusLabel")}</TableHead>
                <TableHead>{t("providerServiceActions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((service) => {
                const canEdit = service.status === "DRAFT" || service.status === "REJECTED";
                const canArchive = service.status !== "PENDING_REVIEW" && service.status !== "ARCHIVED";
                return (
                  <TableRow key={service.id}>
                    <TableCell className="max-w-72 whitespace-normal">
                      <p className="wrap-break-word font-medium">{service.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t("providerUpdatedAt", { date: new Date(service.updatedAt).toLocaleDateString(locale) })}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-normal">{service.category.name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {service.startingPrice === null
                        ? t("priceOnRequest")
                        : formatInrAmount(String(service.startingPrice), locale)}
                    </TableCell>
                    <TableCell>{t("providerAreaCount", { count: service.serviceArea.localityIds.length })}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{t(`providerStatuses.${service.status}`)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-max flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => onView(service)}>
                          <Eye aria-hidden="true" />
                          {t("providerView")}
                        </Button>
                        {canEdit && (
                          <Button type="button" size="sm" variant="outline" onClick={() => onEdit(service)}>
                            <Pencil aria-hidden="true" />
                            {t("providerEdit")}
                          </Button>
                        )}
                        {canEdit && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={submitPending || submitDisabled}
                            onClick={() => onSubmit(service)}
                          >
                            {t("providerSubmit")}
                          </Button>
                        )}
                        {canArchive && (
                          <Button type="button" size="sm" variant="outline" onClick={() => onArchive(service)}>
                            <Archive aria-hidden="true" />
                            {t("providerArchive")}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {submitError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t("providerSubmitFailed")}</AlertDescription>
        </Alert>
      )}
      {isLoaded && (
        <nav aria-label={t("providerServicesPagination")} className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={page <= 1 || isFetching}
            onClick={() => onPageChange(page - 1)}
          >
            {t("previous")}
          </Button>
          <span className="text-sm text-muted-foreground">{t("providerPageNumber", { page })}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasMore || page >= 10_000 || isFetching}
            onClick={() => onPageChange(page + 1)}
          >
            {t("next")}
          </Button>
        </nav>
      )}
    </section>
  );
}
