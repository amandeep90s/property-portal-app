"use client";

import { useLocale, useTranslations } from "next-intl";

import type { ProviderServiceResponse } from "@repo/contracts";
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
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatInrAmount } from "@/lib/format-inr";

type ProviderServiceViewDialogProps = {
  service: ProviderServiceResponse | null;
  localities: { id: string; name: string }[];
  onOpenChange: (open: boolean) => void;
};

export function ProviderServiceViewDialog({ service, localities, onOpenChange }: ProviderServiceViewDialogProps) {
  const t = useTranslations("Services");
  const locale = useLocale();

  return (
    <Dialog open={service !== null} onOpenChange={onOpenChange}>
      {service && (
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-3xl overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{service.title}</DialogTitle>
            <DialogDescription>{t("providerViewDescription")}</DialogDescription>
          </DialogHeader>
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <Detail label={t("categoryFilter")} value={service.category.name} />
            <Detail label={t("providerStatusLabel")} value={t(`providerStatuses.${service.status}`)} />
            <Detail
              label={t("providerPriceType")}
              value={`${t(`providerPriceTypes.${service.priceType}`)} · ${
                service.startingPrice === null
                  ? t("priceOnRequest")
                  : formatInrAmount(String(service.startingPrice), locale)
              }`}
            />
            <Detail
              label={t("providerServiceAreas")}
              value={service.serviceArea.localityIds
                .map((id) => localities.find((locality) => locality.id === id)?.name ?? id)
                .join(", ")}
            />
            <div className="space-y-1 sm:col-span-2">
              <dt className="text-xs font-medium text-muted-foreground">{t("providerServiceDescription")}</dt>
              <dd className="whitespace-pre-wrap wrap-break-word">{service.description}</dd>
            </div>
            {service.moderationReason && (
              <div className="space-y-1 sm:col-span-2">
                <dt className="text-xs font-medium text-muted-foreground">{t("providerModerationReason")}</dt>
                <dd className="whitespace-pre-wrap wrap-break-word">{service.moderationReason}</dd>
              </div>
            )}
            <Detail label={t("providerUpdatedLabel")} value={new Date(service.updatedAt).toLocaleString(locale)} />
          </dl>
        </DialogContent>
      )}
    </Dialog>
  );
}

type ProviderServiceArchiveDialogProps = {
  service: ProviderServiceResponse | null;
  pending: boolean;
  error: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function ProviderServiceArchiveDialog({
  service,
  pending,
  error,
  onOpenChange,
  onConfirm,
}: ProviderServiceArchiveDialogProps) {
  const t = useTranslations("Services");

  return (
    <AlertDialog open={service !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("providerArchiveConfirmTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("providerArchiveConfirmDescription", { title: service?.title ?? "" })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{t("providerArchiveFailed")}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t("providerCancel")}</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant="destructive"
            disabled={pending || !service}
            onClick={(event) => {
              event.preventDefault();
              if (service) onConfirm();
            }}
          >
            {pending ? t("providerSaving") : t("providerArchive")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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
