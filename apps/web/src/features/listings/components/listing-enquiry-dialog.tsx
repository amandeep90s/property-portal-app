"use client";

import { ApiClientError } from "@repo/api-client";
import { enquiryCreateSchema, type EnquiryCreateResponse } from "@repo/contracts";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormInput } from "@/components/form/form-input";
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
import { createListingEnquiry } from "@/features/listings/lib/listing-api";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";

const consentNoticeVersion = "listing-contact-consent-v1";

type EnquiryFormValues = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  message: string;
  consent: boolean;
  marketingOptIn: boolean;
};

export function ListingEnquiryDialog({ slug }: { slug: string }) {
  const t = useTranslations("ListingEnquiry");
  const [open, setOpen] = useState(false);
  const form = useForm<EnquiryFormValues>({
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      message: "",
      consent: false,
      marketingOptIn: false,
    },
  });
  const { clearErrors, subscribe } = form;
  useEffect(() => {
    const unsubscribe = subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        if (isOwnFormFieldName(name, values)) clearErrors(name);
      },
    });
    return unsubscribe;
  }, [clearErrors, subscribe]);
  const mutation = useMutation({
    mutationFn: (values: EnquiryFormValues) =>
      createListingEnquiry(slug, {
        ...values,
        customerEmail: values.customerEmail.trim() || undefined,
        message: values.message.trim() || undefined,
        consentNoticeVersion,
      }),
  });

  function submit(values: EnquiryFormValues) {
    if (mutation.isPending) return;
    form.clearErrors();
    mutation.reset();
    const input = {
      ...values,
      customerEmail: values.customerEmail.trim() || undefined,
      message: values.message.trim() || undefined,
      consentNoticeVersion,
    };
    const result = enquiryCreateSchema.safeParse(input);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (
          field === "customerName" ||
          field === "customerPhone" ||
          field === "customerEmail" ||
          field === "message" ||
          field === "consent" ||
          field === "marketingOptIn"
        ) {
          form.setError(field, { message: t(`validation.${field}`) });
        }
      }
      return;
    }
    mutation.mutate(values);
  }

  function requestErrorMessage(error: Error) {
    if (error instanceof ApiClientError) {
      if (error.status === 429) return t("rateLimited");
      if (error.status === 403) return t("cannotEnquire");
      if (error.status === 404) return t("listingUnavailable");
    }
    return t("requestFailed");
  }

  function handleOpenChange(nextOpen: boolean, eventDetails: { reason?: string }) {
    if (!nextOpen && (mutation.isPending || eventDetails.reason !== "close-press")) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      mutation.reset();
      form.reset();
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button className="h-auto min-h-10 w-full py-2 whitespace-normal" />}>
        {t("open")}
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100%-2rem)] max-w-lg overflow-y-auto sm:max-w-lg"
        showCloseButton={!mutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {mutation.isSuccess ? (
          <EnquirySuccess data={mutation.data} />
        ) : (
          <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            {mutation.isError && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                <AlertDescription>{requestErrorMessage(mutation.error)}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              <FormInput
                control={form.control}
                name="customerName"
                label={t("name")}
                requiredIndicator
                required
                autoComplete="name"
                maxLength={160}
                disabled={mutation.isPending}
              />
              <FormInput
                control={form.control}
                name="customerPhone"
                label={t("phone")}
                description={t("phoneFormat")}
                requiredIndicator
                required
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91XXXXXXXXXX"
                maxLength={16}
                disabled={mutation.isPending}
              />
              <FormInput
                control={form.control}
                name="customerEmail"
                label={t("email")}
                type="email"
                autoComplete="email"
                maxLength={320}
                disabled={mutation.isPending}
              />
              <FormTextarea
                control={form.control}
                name="message"
                label={t("message")}
                rows={4}
                maxLength={2000}
                disabled={mutation.isPending}
              />
              <FormCheckbox
                control={form.control}
                name="consent"
                label={t("consent")}
                description={t("consentNotice")}
                requiredIndicator
                disabled={mutation.isPending}
              />
              <FormCheckbox
                control={form.control}
                name="marketingOptIn"
                label={t("marketing")}
                description={t("marketingNotice")}
                disabled={mutation.isPending}
              />
            </FieldGroup>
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

function EnquirySuccess({ data }: { data: EnquiryCreateResponse }) {
  const t = useTranslations("ListingEnquiry");
  return (
    <Alert>
      <CheckCircle2 />
      <AlertTitle>{t("successTitle")}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{t("successDescription")}</p>
        <div className="grid gap-2 rounded-lg border border-border bg-background p-3 text-foreground">
          <p className="font-medium">{data.seller.name}</p>
          <a className="font-medium underline underline-offset-4" href={`tel:${data.seller.phone}`}>
            {data.seller.phone}
          </a>
          <a
            className="inline-flex items-center gap-2 font-medium underline underline-offset-4"
            href={data.seller.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("whatsapp")}
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        </div>
      </AlertDescription>
    </Alert>
  );
}
