"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminServiceResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

import { adminServicesApi } from "../lib/admin-services-api";

const pageSize = 20;
const maximumPage = 10_000;

export function AdminServicesWorkspace() {
  const t = useTranslations("AdminServices");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedService, setSelectedService] = useState<AdminServiceResponse | null>(null);
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["admin-services", page],
    queryFn: () => adminServicesApi.getQueue({ page, pageSize }),
    gcTime: 0,
    retry: false,
  });

  const decide = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: "PUBLISHED" | "REJECTED"; reason?: string }) =>
      adminServicesApi.decide(id, status === "PUBLISHED" ? { status } : { status, reason: reason ?? "" }),
    onSuccess: async () => {
      setSuccess(true);
      setSelectedService(null);
      await queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
  });

  return (
    <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
      <CardHeader className="border-b border-border/70 bg-muted/20">
        <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("queueTitle")}</CardTitle>
        <CardDescription>{t("queueDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 p-4 sm:p-6">
        {success && (
          <Alert role="status">
            <AlertDescription>{t("decisionSuccess")}</AlertDescription>
          </Alert>
        )}
        {query.isPending && (
          <div role="status" aria-label={t("loading")} className="space-y-3">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        )}
        {query.isError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {query.error instanceof ApiClientError && (query.error.status === 401 || query.error.status === 403)
                  ? t("permissionRequired")
                  : t("loadFailed")}
              </span>
              <Button type="button" variant="outline" onClick={() => void query.refetch()}>
                {t("retry")}
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {query.data?.items.length === 0 && (
          <p className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
            {t(page === 1 ? "empty" : "pageEmpty")}
          </p>
        )}
        {query.data && query.data.items.length > 0 && (
          <div className="overflow-hidden rounded-lg border border-border/70">
            <Table aria-label={t("queueTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("serviceTitle")}</TableHead>
                  <TableHead>{t("providerLabel")}</TableHead>
                  <TableHead>{t("serviceAreaLabel")}</TableHead>
                  <TableHead>{t("statusLabel")}</TableHead>
                  <TableHead>{t("updatedLabel")}</TableHead>
                  <TableHead>{t("reviewService")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data.items.map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="max-w-72 whitespace-normal">
                      <p className="wrap-break-word font-medium">{service.title}</p>
                      <p className="text-sm text-muted-foreground">{service.category.name}</p>
                    </TableCell>
                    <TableCell className="max-w-56 whitespace-normal">
                      <p>{service.provider.businessName || service.provider.fullName}</p>
                      <p className="text-sm text-muted-foreground">{service.provider.cityName}</p>
                    </TableCell>
                    <TableCell>{t("localityCount", { count: service.serviceArea.localityIds.length })}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{t(`statuses.${service.status}`)}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {new Date(service.updatedAt).toLocaleString(locale)}
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          decide.reset();
                          setSuccess(false);
                          setSelectedService(service);
                        }}
                      >
                        {t("reviewService")}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        {query.data && (
          <nav aria-label={t("paginationLabel")} className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1 || query.isFetching}
              onClick={() => setPage((current) => current - 1)}
            >
              {t("previousPage")}
            </Button>
            <span className="text-sm text-muted-foreground">{t("pageNumber", { page })}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!query.data.hasMore || page >= maximumPage || query.isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              {t("nextPage")}
            </Button>
          </nav>
        )}
        <Dialog
          open={selectedService !== null}
          onOpenChange={(open) => {
            if (!open && !decide.isPending) setSelectedService(null);
          }}
        >
          {selectedService && (
            <ServiceReviewDialog
              service={selectedService}
              pending={decide.isPending}
              error={decide.error}
              onPublish={() => decide.mutate({ id: selectedService.id, status: "PUBLISHED" })}
              onReject={(reason) => decide.mutate({ id: selectedService.id, status: "REJECTED", reason })}
            />
          )}
        </Dialog>
      </CardContent>
    </Card>
  );
}

function ServiceReviewDialog({
  service,
  pending,
  error,
  onPublish,
  onReject,
}: {
  service: AdminServiceResponse;
  pending: boolean;
  error: unknown;
  onPublish: () => void;
  onReject: (reason: string) => void;
}) {
  const t = useTranslations("AdminServices");
  const locale = useLocale();
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState(false);
  const reasonId = useId();
  const providerName = service.provider.businessName || service.provider.fullName;
  const price =
    service.startingPrice === null
      ? t("noStartingPrice")
      : new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
          service.startingPrice,
        );

  return (
    <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{service.title}</DialogTitle>
        <DialogDescription>{t("reviewDialogDescription")}</DialogDescription>
      </DialogHeader>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <Detail label={t("categoryLabel")} value={service.category.name} />
        <Detail label={t("providerLabel")} value={`${providerName} · ${service.provider.cityName}`} />
        <Detail label={t("priceLabel")} value={`${t(`priceTypes.${service.priceType}`)} · ${price}`} />
        <Detail label={t("updatedLabel")} value={new Date(service.updatedAt).toLocaleString(locale)} />
        <div className="space-y-1 sm:col-span-2">
          <dt className="text-xs font-medium text-muted-foreground">{t("descriptionLabel")}</dt>
          <dd className="whitespace-pre-wrap wrap-break-word">{service.description}</dd>
        </div>
        <div className="space-y-1 sm:col-span-2">
          <dt className="text-xs font-medium text-muted-foreground">{t("localityIdsLabel")}</dt>
          <dd className="break-all">{service.serviceArea.localityIds.join(", ")}</dd>
        </div>
      </dl>
      <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        {Boolean(error) && (
          <Alert variant="destructive" role="alert" className="sm:col-span-2">
            <AlertDescription>
              {error instanceof ApiClientError && (error.status === 401 || error.status === 403)
                ? t("permissionRequired")
                : t("decisionFailed")}
            </AlertDescription>
          </Alert>
        )}
        <div className="grid gap-2">
          <Label htmlFor={reasonId}>{t("rejectReason")}</Label>
          <Textarea
            id={reasonId}
            value={reason}
            maxLength={2000}
            rows={4}
            disabled={pending}
            aria-invalid={reasonError}
            aria-describedby={reasonError ? `${reasonId}-error` : undefined}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError(false);
            }}
          />
          {reasonError && (
            <p id={`${reasonId}-error`} role="alert" className="text-sm text-destructive">
              {t("reasonRequired")}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Button type="button" disabled={pending} onClick={onPublish}>
            {t("publish")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (!reason.trim()) {
                setReasonError(true);
                return;
              }
              onReject(reason.trim());
            }}
          >
            {t("reject")}
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word">{value}</dd>
    </div>
  );
}
