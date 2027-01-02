"use client";

import { useMutation } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useTransition } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type ContactMessage, contactMessageSchema } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { unwrapApiAction } from "@/lib/api-action-result";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";

import { sendContactMessageAction } from "./contact-actions";

type ContactFormValues = Omit<ContactMessage, "phone"> & { phone: string };

export function ContactForm({ available }: { available: boolean }) {
  const t = useTranslations("Contact");
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const form = useForm<ContactFormValues>({ defaultValues: { name: "", email: "", phone: "", message: "" } });
  const { clearErrors, subscribe } = form;
  useEffect(() => {
    return subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        if (isOwnFormFieldName(name, values)) clearErrors(name);
      },
    });
  }, [clearErrors, subscribe]);
  const mutation = useMutation({
    mutationFn: async (input: ContactMessage) => unwrapApiAction(await sendContactMessageAction(input)),
    onSuccess: () => form.reset(),
  });
  const serviceUnavailable = !available || (mutation.error instanceof ApiClientError && mutation.error.status === 503);
  const fieldsDisabled = serviceUnavailable || mutation.isPending || isRefreshing;

  function submit(values: ContactFormValues) {
    if (fieldsDisabled) return;
    mutation.reset();
    form.clearErrors();
    const result = contactMessageSchema.safeParse(values);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (field === "name" || field === "email" || field === "phone" || field === "message") {
          form.setError(field, { message: t(`validation.${field}`) });
        }
      }
      return;
    }
    mutation.mutate(result.data);
  }

  if (mutation.isSuccess) {
    return (
      <div className="space-y-4">
        <Alert>
          <CheckCircle2 aria-hidden="true" />
          <AlertTitle>{t("successTitle")}</AlertTitle>
          <AlertDescription>{t("successDescription")}</AlertDescription>
        </Alert>
        <Button type="button" variant="outline" onClick={() => mutation.reset()}>
          {t("sendAnother")}
        </Button>
      </div>
    );
  }

  const errorMessage =
    mutation.error instanceof ApiClientError && mutation.error.status === 429
      ? t("rateLimited")
      : mutation.error instanceof ApiClientError && mutation.error.status === 503
        ? t("unavailable")
        : t("requestFailed");

  return (
    <form noValidate method="post" onSubmit={form.handleSubmit(submit)} className="space-y-5">
      {!available && (
        <Alert>
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{t("unavailableTitle")}</AlertTitle>
          <AlertDescription>{t("unavailable")}</AlertDescription>
        </Alert>
      )}
      {serviceUnavailable && (
        <Button
          type="button"
          variant="outline"
          disabled={isRefreshing}
          onClick={() => {
            mutation.reset();
            startRefresh(() => router.refresh());
          }}
        >
          {isRefreshing ? t("checkingAvailability") : t("retryAvailability")}
        </Button>
      )}
      {mutation.isError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>{t("errorTitle")}</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}
      <p className="text-sm leading-6 text-muted-foreground">{t("privacyNotice")}</p>
      <FieldGroup>
        <FormInput
          control={form.control}
          name="name"
          label={t("name")}
          requiredIndicator
          required
          autoComplete="name"
          maxLength={160}
          readOnly={fieldsDisabled}
        />
        <FormInput
          control={form.control}
          name="email"
          label={t("email")}
          requiredIndicator
          required
          type="email"
          autoComplete="email"
          maxLength={320}
          readOnly={fieldsDisabled}
        />
        <FormInput
          control={form.control}
          name="phone"
          label={t("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder={t("phonePlaceholder")}
          maxLength={16}
          readOnly={fieldsDisabled}
        />
        <FormTextarea
          control={form.control}
          name="message"
          label={t("message")}
          requiredIndicator
          required
          rows={6}
          maxLength={4000}
          readOnly={fieldsDisabled}
        />
      </FieldGroup>
      <Button type="submit" disabled={fieldsDisabled}>
        {mutation.isPending ? t("sending") : t("submit")}
      </Button>
    </form>
  );
}
