"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { resetPasswordSchema, tokenSchema } from "@repo/contracts";
import { FormPasswordInput } from "@/components/form/form-password-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
import { useUrlToken } from "@/features/auth/lib/use-url-token";
import { getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

type ResetFormValues = { password: string; confirmPassword: string };

export function ResetPasswordForm({ token: initialToken }: { token?: string }) {
  const t = useTranslations("Auth");
  const { token, resolved } = useUrlToken(initialToken);
  const form = useForm<ResetFormValues>({
    defaultValues: { password: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: authApi.resetPassword,
    onSuccess: () => form.reset(),
  });
  const parsedToken = tokenSchema.safeParse({ token });

  function submit(values: ResetFormValues) {
    form.clearErrors();
    mutation.reset();
    const result = resetPasswordSchema.safeParse({
      token: parsedToken.success ? parsedToken.data.token : "",
      password: values.password,
    });
    if (!result.success) {
      const passwordIssue = getFieldIssue(result.error.issues, "password");
      if (passwordIssue) {
        form.setError("password", {
          message: getPasswordError(passwordIssue, {
            required: t("validation.passwordRequired"),
            tooShort: t("validation.passwordTooShort"),
            tooLong: t("validation.passwordTooLong"),
            complexity: t("validation.passwordComplexity"),
          }),
        });
      }
    }

    const passwordsMatch = values.password === values.confirmPassword;
    if (!passwordsMatch) {
      form.setError("confirmPassword", {
        message: t("validation.passwordMismatch"),
      });
    }
    if (!result.success || !passwordsMatch) return;

    mutation.mutate(result.data);
  }

  const requestError =
    mutation.error instanceof ApiClientError && mutation.error.status === 401
      ? t("errors.invalidToken")
      : mutation.error
        ? t("requestFailed")
        : undefined;

  return (
    <AuthPageShell
      title={t("title.reset")}
      description={t("description.reset")}
      footer={
        <Link className={authLinkClass} href="/login">
          {t("links.login")}
        </Link>
      }
    >
      {!resolved ? (
        <AuthMessage variant="info">{t("submitting")}</AuthMessage>
      ) : !parsedToken.success ? (
        <AuthMessage variant="error">{t("errors.invalidToken")}</AuthMessage>
      ) : (
        <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
          <FieldGroup>
            <FormPasswordInput
              control={form.control}
              name="password"
              label={t("password")}
              description={t("passwordHint")}
              showRequirements
              requiredIndicator
              required
              autoComplete="new-password"
            />
            <FormPasswordInput
              control={form.control}
              name="confirmPassword"
              label={t("confirmPassword")}
              requiredIndicator
              required
              autoComplete="new-password"
            />
          </FieldGroup>
          {mutation.isSuccess && <AuthMessage variant="success">{t("success.reset")}</AuthMessage>}
          {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
          <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending || mutation.isSuccess}>
            {mutation.isPending ? t("submitting") : t("submit.reset")}
          </Button>
        </form>
      )}
    </AuthPageShell>
  );
}
