"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { ProviderServiceResponse } from "@repo/contracts";
import { WorkspacePageHeader } from "@/components/layout/workspace-page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { getLocalities } from "@/features/listings/lib/listing-api";
import { sellerOnboardingApi } from "@/features/seller-onboarding/lib/seller-onboarding-api";

import { ProviderServiceArchiveDialog, ProviderServiceViewDialog } from "./components/provider-service-dialogs";
import { ProviderServiceFormDialog } from "./components/provider-service-form-dialog";
import { ProviderServicesTable } from "./components/provider-services-table";
import { hasCurrentVerifiedIdentity } from "./lib/provider-verification";
import { serviceApi } from "./lib/service-api";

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
  const verification = useQuery({
    queryKey: ["provider-onboarding-verifications"],
    queryFn: sellerOnboardingApi.getMyVerifications,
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
  const identityReady = verification.isSuccess && hasCurrentVerifiedIdentity(verification.data.items);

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
    <main className="flex w-full min-w-0 flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <WorkspacePageHeader
        title={t("providerServicesTitle")}
        description={t("providerServicesDescription")}
        eyebrow={
          <>
            <BriefcaseBusiness className="size-4 text-primary" aria-hidden="true" />
            {t("providerTools")}
          </>
        }
      />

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
          {verification.isPending ? (
            <Alert>
              <AlertDescription>{t("providerIdentityCheckPending")}</AlertDescription>
            </Alert>
          ) : verification.isError ? (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{t("providerIdentityCheckFailed")}</span>
                <Link href="/provider/onboarding" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  {t("providerIdentitySetupLink")}
                </Link>
              </AlertDescription>
            </Alert>
          ) : !identityReady ? (
            <Alert>
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{t("providerIdentityRequired")}</span>
                <Link href="/provider/onboarding" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  {t("providerIdentitySetupLink")}
                </Link>
              </AlertDescription>
            </Alert>
          ) : null}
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
            submitDisabled={!identityReady}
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
