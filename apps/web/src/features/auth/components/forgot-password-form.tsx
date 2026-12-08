"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { emailSchemaBody } from "@repo/contracts";
import { Button } from "@/components/ui/button";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { getEmailError, getFieldIssue } from "@/features/auth/lib/validation";

type EmailFormValues = { email: string };

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const form = useForm<EmailFormValues>({ defaultValues: { email: "" } });
  const mutation = useMutation({ mutationFn: authApi.requestPasswordReset });

  function submit(values: EmailFormValues) {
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

    form.clearErrors();
    mutation.mutate(result.data);
  }

  return (
    <AuthPageShell
      title={t("title.forgot")}
      description={t("description.forgot")}
      footer={
        <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">
          {t("links.login")}
        </Link>
      }
    >
      <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
        <AuthFormField
          id="email"
          label={t("email")}
          type="email"
          autoComplete="email"
          registration={form.register("email", {
            onChange: () => form.clearErrors("email"),
          })}
          error={form.formState.errors.email?.message}
        />
        {mutation.isSuccess && <AuthMessage variant="success">{t("success.forgot")}</AuthMessage>}
        {mutation.isError && <AuthMessage variant="error">{t("requestFailed")}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t("submitting") : t("submit.forgot")}
        </Button>
      </form>
    </AuthPageShell>
  );
}
