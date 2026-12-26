"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { serviceEnquiryCreateSchema } from "@repo/contracts";
import { FormCheckbox } from "@/components/form/form-checkbox";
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
import { FieldGroup } from "@/components/ui/field";

import { serviceApi } from "../lib/service-api";

const consentNoticeVersion = "service-contact-consent-v1";

type EnquiryValues = { message: string; consent: boolean };

export function ServiceEnquiryDialog({ serviceId }: { serviceId: string }) {
  const t = useTranslations("Services");
  const [open, setOpen] = useState(false);
  const form = useForm<EnquiryValues>({
    defaultValues: { message: "", consent: false },
  });
  const mutation = useMutation({
    mutationFn: (values: EnquiryValues) =>
      serviceApi.createEnquiry(serviceId, {
        message: values.message.trim() || undefined,
        consent: true,
        consentNoticeVersion,
      }),
  });

  function submit(values: EnquiryValues) {
    if (mutation.isPending) return;
    form.clearErrors();
    mutation.reset();
    if (!values.consent) {
      form.setError("consent", { message: t("consentRequired") });
      return;
    }
    const input = {
      message: values.message.trim() || undefined,
      consent: true as const,
      consentNoticeVersion,
    };
    const parsed = serviceEnquiryCreateSchema.safeParse(input);
    if (!parsed.success) {
      form.setError("consent", { message: t("consentRequired") });
      return;
    }
    mutation.mutate(values);
  }

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.status === 429
        ? t("rateLimited")
        : mutation.error.status === 401
          ? t("signInRequired")
          : t("requestFailed")
      : t("requestFailed");

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && mutation.isPending) return;
        setOpen(nextOpen);
        if (!nextOpen) {
          mutation.reset();
          form.reset();
        }
      }}
    >
      <DialogTrigger render={<Button />}>{t("enquire")}</DialogTrigger>
      <DialogContent className="max-w-lg" showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>{t("enquiryTitle")}</DialogTitle>
          <DialogDescription>{t("enquiryDescription")}</DialogDescription>
        </DialogHeader>
        {mutation.isSuccess ? (
          <Alert role="status">
            <AlertTitle>{t("enquirySuccessTitle")}</AlertTitle>
            <AlertDescription>{t("enquirySuccess")}</AlertDescription>
          </Alert>
        ) : (
          <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            {mutation.isError && (
              <Alert variant="destructive">
                <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <FormTextarea
                control={form.control}
                name="message"
                label={t("enquiryMessage")}
                rows={4}
                maxLength={2000}
                disabled={mutation.isPending}
              />
              <FormCheckbox
                control={form.control}
                name="consent"
                label={t("consentLabel")}
                description={t("consentNotice")}
                requiredIndicator
                disabled={mutation.isPending}
              />
            </FieldGroup>
            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? t("submitting") : t("submitEnquiry")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
