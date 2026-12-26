"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { registerSchema } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { FormPasswordInput } from "@/components/form/form-password-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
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
  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: () => form.reset(),
  });

  function submit(values: RegisterFormValues) {
    form.clearErrors();
    mutation.reset();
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

  return (
    <AuthPageShell
      title={t("title.register")}
      description={t("description.register")}
      footer={
        <p>
          {t("footer.haveAccount")}{" "}
          <Link className={authLinkClass} href="/login">
            {t("links.login")}
          </Link>
        </p>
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
          <FormPasswordInput
            control={form.control}
            name="password"
            label={t("password")}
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
