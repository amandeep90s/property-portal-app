"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { registerSchema } from "@repo/contracts";
import { Button } from "@/components/ui/button";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { getEmailError, getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

type RegisterFormValues = {
  email: string;
  password: string;
  confirmPassword: string;
};

export function RegisterForm() {
  const t = useTranslations("Auth");
  const form = useForm<RegisterFormValues>({
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });
  const mutation = useMutation({ mutationFn: authApi.register });

  function submit(values: RegisterFormValues) {
    form.clearErrors();
    const result = registerSchema.safeParse(values);
    if (!result.success) {
      const emailIssue = getFieldIssue(result.error.issues, "email");
      const passwordIssue = getFieldIssue(result.error.issues, "password");
      if (emailIssue) {
        form.setError("email", {
          message: getEmailError(emailIssue, {
            invalid: t("validation.invalidEmail"),
            tooLong: t("validation.emailTooLong"),
          }),
        });
      }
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

  return (
    <AuthPageShell
      title={t("title.register")}
      description={t("description.register")}
      footer={
        <p>
          {t("footer.haveAccount")}{" "}
          <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/login">
            {t("links.login")}
          </Link>
        </p>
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
        {mutation.isSuccess && (
          <AuthMessage variant="success">
            {t("success.register")}{" "}
            <Link className="font-medium underline underline-offset-4" href="/verify-email">
              {t("links.verifyEmail")}
            </Link>
          </AuthMessage>
        )}
        {mutation.isError && <AuthMessage variant="error">{t("requestFailed")}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending || mutation.isSuccess}>
          {mutation.isPending ? t("submitting") : t("submit.register")}
        </Button>
      </form>
    </AuthPageShell>
  );
}
