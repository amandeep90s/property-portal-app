"use client";

import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type GoodsEnquiryCreateInput, goodsEnquiryCreateSchema } from "@repo/contracts";
import { ContactRevealSuccess } from "@/components/contact-reveal-success";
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
import { unwrapApiAction } from "@/lib/api-action-result";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";

import { createGoodsEnquiryAction } from "../lib/goods-enquiry-actions";

type Values = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  message: string;
  consent: boolean;
  marketingOptIn: boolean;
};

export function GoodsEnquiryDialog({ id }: { id: string }) {
  const t = useTranslations("ListingEnquiry");
  const goodsT = useTranslations("GoodsEnquiry");
  const [open, setOpen] = useState(false);
  const form = useForm<Values>({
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
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name, values }) => {
          if (isOwnFormFieldName(name, values)) clearErrors(name);
        },
      }),
    [clearErrors, subscribe],
  );
  const mutation = useMutation({
    mutationFn: async (input: GoodsEnquiryCreateInput) => unwrapApiAction(await createGoodsEnquiryAction(id, input)),
    gcTime: 0,
  });

  function submit(values: Values) {
    if (mutation.isPending) return;
    form.clearErrors();
    mutation.reset();
    const result = goodsEnquiryCreateSchema.safeParse({
      ...values,
      customerEmail: values.customerEmail.trim() || undefined,
      message: values.message.trim() || undefined,
      consentNoticeVersion: "goods-contact-consent-v1",
    });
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
    mutation.mutate(result.data);
  }

  const error = mutation.error;
  const errorMessage =
    error instanceof ApiClientError && error.status === 429
      ? t("rateLimited")
      : error instanceof ApiClientError && error.status === 401
        ? goodsT("sessionExpired")
        : error instanceof ApiClientError && error.status === 403
          ? t("cannotEnquire")
          : error instanceof ApiClientError && error.status === 404
            ? t("listingUnavailable")
            : t("requestFailed");

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (!nextOpen && (mutation.isPending || details.reason !== "close-press")) return;
        setOpen(nextOpen);
        if (!nextOpen) {
          mutation.reset();
          form.reset();
        }
      }}
    >
      <DialogTrigger render={<Button className="h-auto min-h-10 w-full whitespace-normal py-2" />}>
        {t("open")}
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100%-2rem)] max-w-lg overflow-y-auto sm:max-w-lg"
        showCloseButton={!mutation.isPending}
      >
        <span className="sr-only" role="status">
          {mutation.isSuccess ? t("successTitle") : ""}
        </span>
        <DialogHeader>
          <DialogTitle>{mutation.isSuccess ? t("successTitle") : goodsT("title")}</DialogTitle>
          <DialogDescription>{mutation.isSuccess ? t("successDescription") : goodsT("description")}</DialogDescription>
        </DialogHeader>
        {mutation.isSuccess ? (
          <ContactRevealSuccess seller={mutation.data.seller} />
        ) : (
          <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            {mutation.isError && (
              <Alert variant="destructive" role="alert">
                <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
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
                description={goodsT("consentNotice")}
                requiredIndicator
                disabled={mutation.isPending}
              />
              <FormCheckbox
                control={form.control}
                name="marketingOptIn"
                label={goodsT("marketing")}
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
