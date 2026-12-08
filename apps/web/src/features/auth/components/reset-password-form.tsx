"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { resetPasswordSchema, tokenSchema } from "@repo/contracts";
import { Button } from "@/components/ui/button";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

type ResetFormValues = { password: string; confirmPassword: string };

export function ResetPasswordForm({ token }: { token?: string }) {
  const t = useTranslations("Auth");
  const form = useForm<ResetFormValues>({
    defaultValues: { password: "", confirmPassword: "" },
  });
  const mutation = useMutation({ mutationFn: authApi.resetPassword });
  const parsedToken = tokenSchema.safeParse({ token });

  function submit(values: ResetFormValues) {
    form.clearErrors();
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
        <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">
          {t("links.login")}
        </Link>
      }
    >
      {!parsedToken.success ? (
        <AuthMessage variant="error">{t("errors.invalidToken")}</AuthMessage>
      ) : (
        <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
          <AuthFormField
            id="password"
            label={t("password")}
            type="password"
            autoComplete="new-password"
            registration={form.register("password", {
              onChange: () => {
                form.clearErrors("password");
                form.clearErrors("confirmPassword");
              },
            })}
            error={form.formState.errors.password?.message}
          />
          <p className="-mt-2 text-xs text-muted-foreground">{t("passwordHint")}</p>
          <AuthFormField
            id="confirm-password"
            label={t("confirmPassword")}
            type="password"
            autoComplete="new-password"
            registration={form.register("confirmPassword", {
              onChange: () => form.clearErrors("confirmPassword"),
            })}
            error={form.formState.errors.confirmPassword?.message}
          />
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
