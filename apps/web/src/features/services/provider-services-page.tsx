"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { ProviderServiceResponse } from "@repo/contracts";
import { BriefcaseBusiness, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { getLocalities } from "@/features/listings/lib/listing-api";
import { serviceApi } from "./lib/service-api";
import { ProviderServiceArchiveDialog, ProviderServiceViewDialog } from "./components/provider-service-dialogs";
import { ProviderServiceFormDialog } from "./components/provider-service-form-dialog";
import { ProviderServicesTable } from "./components/provider-services-table";

export function ProviderServicesPage() {
  const t = useTranslations("Services");
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [saved, setSaved] = useState<"created" | "updated" | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ProviderServiceResponse | null>(null);
  const [viewingService, setViewingService] = useState<ProviderServiceResponse | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ProviderServiceResponse | null>(null);

  const services = useQuery({
    queryKey: ["provider-services", page],
    queryFn: () => serviceApi.listProviderServices({ page, pageSize: 20 }),
    retry: false,
  });
  const localities = useQuery({
    queryKey: ["provider-service-localities"],
    queryFn: () => getLocalities({ countryCode: "IN", stateCode: "PB", cityName: "Pathankot" }),
    retry: false,
  });
  const submit = useMutation({
    mutationFn: (id: string) => serviceApi.submitProviderService(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["provider-services"] }),
  });
  const archive = useMutation({
    mutationFn: (id: string) => serviceApi.archiveProviderService(id),
    onSuccess: async () => {
      setArchiveTarget(null);
      if (page > 1 && services.data?.items.length === 1) setPage((current) => current - 1);
      await queryClient.invalidateQueries({ queryKey: ["provider-services"] });
    },
  });

  const forbidden = services.error instanceof ApiClientError && services.error.status === 403;
  const unauthorized = services.error instanceof ApiClientError && services.error.status === 401;
  const serviceItems = services.data?.items ?? [];

  function openCreateDialog() {
    setSaved(null);
    setSelectedService(null);
    setFormOpen(true);
  }

  function openEditDialog(service: ProviderServiceResponse) {
    setSaved(null);
    setSelectedService(service);
    setFormOpen(true);
  }

  return (
    <main className="mx-auto flex w-full flex-col gap-7 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="flex flex-col justify-between gap-5 rounded-xl border border-border bg-muted/30 p-5 sm:flex-row sm:items-end sm:p-7">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <BriefcaseBusiness className="size-4 text-primary" aria-hidden="true" />
            <span>{t("providerTools")}</span>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("providerServicesTitle")}</h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("providerServicesDescription")}</p>
          </div>
        </div>
        <Button type="button" className="w-fit shrink-0" onClick={openCreateDialog}>
          <Plus aria-hidden="true" />
          {t("createProviderService")}
        </Button>
      </header>

      {unauthorized ? (
        <section className="max-w-xl space-y-3" role="alert">
          <p className="text-sm leading-6 text-muted-foreground">{t("signInRequired")}</p>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            {t("signIn")}
          </Link>
        </section>
      ) : forbidden ? (
        <section className="max-w-xl space-y-3" role="alert">
          <p className="text-sm leading-6 text-muted-foreground">{t("providerRequired")}</p>
          <Link href="/account" className={buttonVariants({ variant: "outline" })}>
            {t("manageAccount")}
          </Link>
        </section>
      ) : (
        <div className="min-w-0 space-y-5">
          {saved && (
            <Alert role="status">
              <AlertDescription>
                {t(saved === "updated" ? "providerDraftUpdated" : "providerDraftSaved")}
              </AlertDescription>
            </Alert>
          )}
          <ProviderServiceFormDialog
            open={formOpen}
            service={selectedService}
            onOpenChange={(open) => {
              setFormOpen(open);
              if (!open) setSelectedService(null);
            }}
            onSaved={(updated) => {
              setSaved(updated ? "updated" : "created");
              setPage(1);
            }}
          />
          <ProviderServicesTable
            items={serviceItems}
            isPending={services.isPending}
            isError={services.isError}
            isLoaded={services.isSuccess}
            isFetching={services.isFetching}
            hasMore={services.data?.hasMore ?? false}
            page={page}
            submitPending={submit.isPending}
            submitError={submit.isError}
            onRetry={() => void services.refetch()}
            onPageChange={setPage}
            onCreate={openCreateDialog}
            onView={setViewingService}
            onEdit={openEditDialog}
            onSubmit={(service) => {
              submit.reset();
              submit.mutate(service.id);
            }}
            onArchive={(service) => {
              archive.reset();
              setArchiveTarget(service);
            }}
          />
          <ProviderServiceViewDialog
            service={viewingService}
            localities={localities.data ?? []}
            onOpenChange={(open) => {
              if (!open) setViewingService(null);
            }}
          />
          <ProviderServiceArchiveDialog
            service={archiveTarget}
            pending={archive.isPending}
            error={archive.isError}
            onOpenChange={(open) => {
              if (!open && !archive.isPending) setArchiveTarget(null);
            }}
            onConfirm={() => {
              if (archiveTarget) archive.mutate(archiveTarget.id);
            }}
          />
        </div>
      )}
    </main>
  );
}
