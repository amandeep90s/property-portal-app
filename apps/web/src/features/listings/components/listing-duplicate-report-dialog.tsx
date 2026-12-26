"use client";

import { useMutation } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { parseDuplicateReportDescription } from "../lib/duplicate-report-input";
import { createListingDuplicateReport } from "../lib/listing-api";

type ReportForm = { description: string };

export function ListingDuplicateReportDialog({ listingId }: { listingId: string }) {
  const t = useTranslations("ListingDuplicateReport");
  const [open, setOpen] = useState(false);
  const form = useForm<ReportForm>({ defaultValues: { description: "" } });
  const { clearErrors, subscribe } = form;
  useEffect(() => {
    return subscribe({
      formState: { values: true },
      callback: ({ name }) => {
        if (name === "description") clearErrors("description");
      },
    });
  }, [clearErrors, subscribe]);
  const mutation = useMutation({
    mutationFn: createListingDuplicateReport.bind(null, listingId),
  });

  function submit(values: ReportForm) {
    if (mutation.isPending || mutation.isSuccess) return;
    form.clearErrors();
    const result = parseDuplicateReportDescription(values.description);
    if (!result.success) {
      form.setError("description", { message: t("descriptionInvalid") });
      return;
    }
    mutation.mutate(result.data);
  }

  function requestErrorMessage(error: Error) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return t("sessionExpired");
      if (error.status === 403) return t("cannotReport");
      if (error.status === 404) return t("listingUnavailable");
      if (error.status === 429) return t("rateLimited");
    }
    return t("requestFailed");
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !mutation.isPending && setOpen(nextOpen)}>
      <DialogTrigger render={<Button variant="destructive" className="w-full" />}>{t("open")}</DialogTrigger>
      <DialogContent
        className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg"
        showCloseButton={!mutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("explanation")}</DialogDescription>
        </DialogHeader>
        {mutation.isSuccess ? (
          <Alert role="status">
            <CheckCircle2 />
            <AlertTitle>{t("successTitle")}</AlertTitle>
            <AlertDescription>{t("successDescription")}</AlertDescription>
          </Alert>
        ) : (
          <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            {mutation.isError && (
              <Alert variant="destructive" role="alert">
                <AlertCircle />
                <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                <AlertDescription>{requestErrorMessage(mutation.error)}</AlertDescription>
              </Alert>
            )}
            <FormTextarea
              control={form.control}
              name="description"
              label={t("descriptionLabel")}
              description={t("descriptionHint")}
              rows={4}
              maxLength={2000}
              disabled={mutation.isPending}
            />
            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? t("submitting") : t("submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
