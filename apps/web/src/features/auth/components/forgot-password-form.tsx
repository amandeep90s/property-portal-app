"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { emailSchemaBody } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
import { getEmailError, getFieldIssue } from "@/features/auth/lib/validation";

type EmailFormValues = { email: string };

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const form = useForm<EmailFormValues>({ defaultValues: { email: "" } });
  const mutation = useMutation({
    mutationFn: authApi.requestPasswordReset,
    onSuccess: () => form.reset(),
  });

  function submit(values: EmailFormValues) {
    form.clearErrors();
    mutation.reset();
    const result = emailSchemaBody.safeParse(values);
    if (!result.success) {
      const emailIssue = getFieldIssue(result.error.issues, "email");
      form.setError("email", {
        message: getEmailError(emailIssue, {
          invalid: t("validation.invalidEmail"),
          tooLong: t("validation.emailTooLong"),
        }),
      });
      return;
    }

    mutation.mutate(result.data);
  }

  return (
    <AuthPageShell
      title={t("title.forgot")}
      description={t("description.forgot")}
      footer={
        <Link className={authLinkClass} href="/login">
          {t("links.login")}
        </Link>
      }
    >
      <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
        <FieldGroup>
          <FormInput
            control={form.control}
            name="email"
            label={t("email")}
            requiredIndicator
            required
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
          />
        </FieldGroup>
        {mutation.isSuccess && <AuthMessage variant="success">{t("success.forgot")}</AuthMessage>}
        {mutation.isError && <AuthMessage variant="error">{t("requestFailed")}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t("submitting") : t("submit.forgot")}
        </Button>
      </form>
    </AuthPageShell>
  );
}
