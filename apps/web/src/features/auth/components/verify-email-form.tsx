"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { emailSchemaBody, tokenSchema } from "@repo/contracts";
import { Button } from "@/components/ui/button";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { getEmailError, getFieldIssue } from "@/features/auth/lib/validation";

type EmailFormValues = { email: string };

export function VerifyEmailForm({ token }: { token?: string }) {
  const t = useTranslations("Auth");
  const form = useForm<EmailFormValues>({ defaultValues: { email: "" } });
  const verifyMutation = useMutation({ mutationFn: authApi.verifyEmail });
  const resendMutation = useMutation({
    mutationFn: authApi.resendVerificationEmail,
  });
  const parsedToken = tokenSchema.safeParse({ token });

  function resend(values: EmailFormValues) {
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
    resendMutation.mutate(result.data);
  }

  const verifyError =
    verifyMutation.error instanceof ApiClientError && verifyMutation.error.status === 401
      ? t("errors.invalidToken")
      : verifyMutation.error
        ? t("requestFailed")
        : undefined;

  return (
    <AuthPageShell
      title={t("title.verify")}
      description={t("description.verify")}
      footer={
        <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">
          {t("links.login")}
        </Link>
      }
    >
      <div className="space-y-4">
        {!parsedToken.success && <AuthMessage variant="info">{t("missingToken")}</AuthMessage>}
        {parsedToken.success && (
          <>
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={verifyMutation.isPending || verifyMutation.isSuccess}
              onClick={() => verifyMutation.mutate(parsedToken.data)}
            >
              {verifyMutation.isPending ? t("submitting") : t("submit.verify")}
            </Button>
            {verifyMutation.isSuccess && <AuthMessage variant="success">{t("success.verify")}</AuthMessage>}
            {verifyError && <AuthMessage variant="error">{verifyError}</AuthMessage>}
          </>
        )}
        <div className="border-t border-border pt-4">
          <p className="mb-3 text-sm text-muted-foreground">{t("resendDescription")}</p>
          <form noValidate onSubmit={form.handleSubmit(resend)} className="space-y-4">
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
            {resendMutation.isSuccess && <AuthMessage variant="success">{t("success.resendVerification")}</AuthMessage>}
            {resendMutation.isError && <AuthMessage variant="error">{t("requestFailed")}</AuthMessage>}
            <Button type="submit" variant="outline" className="w-full" disabled={resendMutation.isPending}>
              {resendMutation.isPending ? t("submitting") : t("submit.resendVerification")}
            </Button>
          </form>
        </div>
      </div>
    </AuthPageShell>
  );
}
