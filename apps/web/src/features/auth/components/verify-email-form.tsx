"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { emailSchemaBody, tokenSchema } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
import { useUrlToken } from "@/features/auth/lib/use-url-token";
import { getEmailError, getFieldIssue } from "@/features/auth/lib/validation";

type EmailFormValues = { email: string };

export function VerifyEmailForm({ token: initialToken }: { token?: string }) {
  const t = useTranslations("Auth");
  const { token, resolved } = useUrlToken(initialToken);
  const form = useForm<EmailFormValues>({ defaultValues: { email: "" } });
  const verifyMutation = useMutation({ mutationFn: authApi.verifyEmail });
  const resendMutation = useMutation({
    mutationFn: authApi.resendVerificationEmail,
    onSuccess: () => form.reset(),
  });
  const parsedToken = tokenSchema.safeParse({ token });

  function resend(values: EmailFormValues) {
    form.clearErrors();
    resendMutation.reset();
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
        <Link className={authLinkClass} href="/login">
          {t("links.login")}
        </Link>
      }
    >
      <div className="space-y-4">
        {!resolved && <AuthMessage variant="info">{t("submitting")}</AuthMessage>}
        {resolved && !parsedToken.success && <AuthMessage variant="info">{t("missingToken")}</AuthMessage>}
        {resolved && parsedToken.success && (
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
          <form method="post" noValidate onSubmit={form.handleSubmit(resend)} className="space-y-4">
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
            {resendMutation.isSuccess && <AuthMessage variant="success">{t("success.resendVerification")}</AuthMessage>}
            {resendMutation.isError && <AuthMessage variant="error">{t("requestFailed")}</AuthMessage>}
            <Button type="submit" variant="outline" size="lg" className="w-full" disabled={resendMutation.isPending}>
              {resendMutation.isPending ? t("submitting") : t("submit.resendVerification")}
            </Button>
          </form>
        </div>
      </div>
    </AuthPageShell>
  );
}
