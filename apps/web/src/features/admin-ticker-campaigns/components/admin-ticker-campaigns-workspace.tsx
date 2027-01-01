"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import type { AdminTickerCampaignResponse } from "@repo/contracts";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormInput } from "@/components/form/form-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { adminTickerCampaignsApi } from "../lib/admin-ticker-campaigns-api";

const queryKey = ["admin-ticker-campaigns"];
const campaignFormSchema = z
  .object({
    advertiser: z.string().trim().min(1).max(160),
    titleEn: z.string().trim().min(1).max(120),
    titlePa: z.string().trim().min(1).max(120),
    titleHi: z.string().trim().min(1).max(120),
    href: z.string().trim().min(1).max(2048).refine(isAllowedDestination),
    openInNewTab: z.boolean(),
    startsAt: z
      .string()
      .min(1)
      .refine((value) => Number.isFinite(Date.parse(value))),
    endsAt: z
      .string()
      .min(1)
      .refine((value) => Number.isFinite(Date.parse(value))),
    sortOrder: z
      .string()
      .regex(/^\d+$/)
      .refine((value) => Number(value) <= 10000),
  })
  .refine((values) => Date.parse(values.endsAt) > Date.parse(values.startsAt), {
    path: ["endsAt"],
    message: "End date must be after start date",
  });

type CampaignFormValues = z.infer<typeof campaignFormSchema>;

const emptyForm: CampaignFormValues = {
  advertiser: "",
  titleEn: "",
  titlePa: "",
  titleHi: "",
  href: "",
  openInNewTab: false,
  startsAt: "",
  endsAt: "",
  sortOrder: "0",
};

export function AdminTickerCampaignsWorkspace() {
  const t = useTranslations("AdminTickerCampaigns");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<AdminTickerCampaignResponse | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<AdminTickerCampaignResponse | undefined>();
  const query = useQuery({
    queryKey,
    queryFn: () => adminTickerCampaignsApi.list({ page: 1, pageSize: 50 }),
    retry: false,
  });
  const remove = useMutation({
    mutationFn: (id: string) => adminTickerCampaignsApi.delete(id),
    onSuccess: async () => {
      setDeleteTarget(undefined);
      await queryClient.invalidateQueries({ queryKey });
    },
  });
  const statusChange = useMutation({
    mutationFn: ({ campaign, status }: { campaign: AdminTickerCampaignResponse; status: "SCHEDULED" | "PAUSED" }) =>
      adminTickerCampaignsApi.update(campaign.id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  const openCreate = () => {
    setSelected(undefined);
    setDialogOpen(true);
  };
  const openEdit = (campaign: AdminTickerCampaignResponse) => {
    setSelected(campaign);
    setDialogOpen(true);
  };
  const save = async (values: CampaignFormValues) => {
    const payload = {
      advertiser: values.advertiser,
      titleEn: values.titleEn,
      titlePa: values.titlePa,
      titleHi: values.titleHi,
      href: values.href,
      openInNewTab: values.openInNewTab,
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      sortOrder: Number(values.sortOrder),
    };
    if (selected) await adminTickerCampaignsApi.update(selected.id, payload);
    else await adminTickerCampaignsApi.create(payload);
    await queryClient.invalidateQueries({ queryKey });
    setDialogOpen(false);
  };
  return (
    <>
      <Card className="min-w-0 rounded-xl border-border/70 bg-card shadow-none">
        <CardHeader className="flex flex-col gap-4 border-b border-border/70 bg-muted/20 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="font-heading text-xl font-medium tracking-tight">{t("campaignsTitle")}</CardTitle>
            <CardDescription>{t("campaignsDescription")}</CardDescription>
          </div>
          <Button type="button" onClick={openCreate}>
            {t("create")}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4 p-4 sm:p-6">
          {query.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("loadFailed")}</AlertDescription>
            </Alert>
          )}
          {remove.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("deleteFailed")}</AlertDescription>
            </Alert>
          )}
          {statusChange.isError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{t("saveFailed")}</AlertDescription>
            </Alert>
          )}
          {query.isPending ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t("loading")}
            </p>
          ) : query.data?.items.length === 0 ? (
            <p className="rounded-lg border border-border p-4 text-sm text-muted-foreground">{t("empty")}</p>
          ) : query.data ? (
            <div className="overflow-hidden rounded-lg border border-border/70">
              <Table aria-label={t("campaignsTitle")} className="[&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-5">
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("advertiser")}</TableHead>
                    <TableHead>{t("titleEn")}</TableHead>
                    <TableHead>{t("campaignWindow")}</TableHead>
                    <TableHead>{t("statusLabel")}</TableHead>
                    <TableHead>{t("destinationBehavior")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {query.data.items.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell className="font-medium">{campaign.advertiser}</TableCell>
                      <TableCell className="max-w-64 truncate">{campaign.titleEn}</TableCell>
                      <TableCell>{formatWindow(campaign, locale)}</TableCell>
                      <TableCell>{t(`statuses.${campaign.displayStatus}`)}</TableCell>
                      <TableCell>{t(campaign.openInNewTab ? "newTab" : "sameTab")}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(campaign)}>
                            {t("edit")}
                          </Button>
                          {campaign.status !== "CANCELLED" && campaign.status !== "COMPLETED" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={statusChange.isPending}
                              onClick={() =>
                                statusChange.mutate({
                                  campaign,
                                  status: campaign.status === "PAUSED" ? "SCHEDULED" : "PAUSED",
                                })
                              }
                            >
                              {t(campaign.status === "PAUSED" ? "resume" : "pause")}
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(campaign)}
                          >
                            {t("delete")}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <CampaignDialog
        key={dialogOpen ? (selected?.id ?? "new") : "closed"}
        open={dialogOpen}
        item={selected}
        onOpenChange={setDialogOpen}
        onSave={save}
      />
      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(undefined)}
        onConfirm={() => deleteTarget && remove.mutate(deleteTarget.id)}
        description={t("deleteDescription", { advertiser: deleteTarget?.advertiser ?? "" })}
        pending={remove.isPending}
        error={remove.isError ? t("deleteFailed") : undefined}
      />
    </>
  );
}

function CampaignDialog({
  open,
  item,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  item?: AdminTickerCampaignResponse;
  onOpenChange: (open: boolean) => void;
  onSave: (values: CampaignFormValues) => Promise<void>;
}) {
  const t = useTranslations("AdminTickerCampaigns");
  const [saveError, setSaveError] = useState(false);
  const formatError = () => t("invalidField");
  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: item ? toFormValues(item) : emptyForm,
  });

  const submit = form.handleSubmit(async (values) => {
    setSaveError(false);
    try {
      await onSave(values);
    } catch {
      setSaveError(true);
    }
  });
  const title = item ? t("editCampaign") : t("createTitle");

  return (
    <Dialog open={open} onOpenChange={(next) => !form.formState.isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t("createDescription")}</DialogDescription>
        </DialogHeader>
        <form id="ticker-campaign-form" className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          {saveError && (
            <Alert variant="destructive" className="sm:col-span-2" role="alert">
              <AlertDescription>{t("saveFailed")}</AlertDescription>
            </Alert>
          )}
          <FormInput
            control={form.control}
            name="advertiser"
            label={t("advertiser")}
            requiredIndicator
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="titleEn"
            label={t("titleEn")}
            requiredIndicator
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="titlePa"
            label={t("titlePa")}
            requiredIndicator
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="titleHi"
            label={t("titleHi")}
            requiredIndicator
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="href"
            label={t("destination")}
            requiredIndicator
            formatError={formatError}
            className="sm:col-span-2"
            placeholder="https:// or /local-path"
          />
          <FormCheckbox
            control={form.control}
            name="openInNewTab"
            label={t("openInNewTab")}
            description={t("openInNewTabDescription")}
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="sortOrder"
            label={t("sortOrder")}
            type="number"
            min="0"
            step="1"
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="startsAt"
            label={t("startsAt")}
            type="datetime-local"
            requiredIndicator
            formatError={formatError}
          />
          <FormInput
            control={form.control}
            name="endsAt"
            label={t("endsAt")}
            type="datetime-local"
            requiredIndicator
            formatError={formatError}
          />
        </form>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={form.formState.isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" form="ticker-campaign-form" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? t("saving") : item ? t("saveChanges") : t("create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function toFormValues(item: AdminTickerCampaignResponse): CampaignFormValues {
  return {
    advertiser: item.advertiser,
    titleEn: item.titleEn,
    titlePa: item.titlePa,
    titleHi: item.titleHi,
    href: item.href,
    openInNewTab: item.openInNewTab,
    startsAt: toDateTimeLocal(item.startsAt),
    endsAt: toDateTimeLocal(item.endsAt),
    sortOrder: String(item.sortOrder),
  };
}

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function formatWindow(item: AdminTickerCampaignResponse, locale: string) {
  const format = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  return `${format(item.startsAt)} – ${format(item.endsAt)}`;
}

function isAllowedDestination(value: string) {
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
