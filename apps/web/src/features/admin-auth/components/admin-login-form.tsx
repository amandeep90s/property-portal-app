"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { adminLoginSchema, type AdminLoginInput } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { FormInputOTP } from "@/components/form/form-input-otp";
import { FormPasswordInput } from "@/components/form/form-password-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
import { getEmailError, getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";

export function AdminLoginForm() {
  const t = useTranslations("AdminAuth");
  const authT = useTranslations("Auth");
  const router = useRouter();
  const form = useForm<AdminLoginInput>({
    defaultValues: { email: "", password: "", code: "" },
  });
  const mutation = useMutation({
    mutationFn: adminAuthApi.login,
    onSuccess: () => {
      form.reset();
      router.replace("/admin");
      router.refresh();
    },
  });

  function submit(values: AdminLoginInput) {
    form.clearErrors();
    mutation.reset();
    const result = adminLoginSchema.safeParse(values);
    if (!result.success) {
      const emailIssue = getFieldIssue(result.error.issues, "email");
      const passwordIssue = getFieldIssue(result.error.issues, "password");
      const codeIssue = getFieldIssue(result.error.issues, "code");
      if (emailIssue) {
        form.setError("email", {
          message: getEmailError(emailIssue, {
            invalid: t("validation.invalidEmail"),
            tooLong: t("validation.invalidEmail"),
          }),
        });
      }
      if (passwordIssue) {
        form.setError("password", {
          message: getPasswordError(
            passwordIssue,
            {
              required: t("validation.passwordRequired"),
              tooShort: t("validation.passwordRequired"),
              tooLong: authT("validation.passwordTooLong"),
            },
            true,
          ),
        });
      }
      if (codeIssue) {
        form.setError("code", { message: t("validation.codeRequired") });
      }
      return;
    }

    mutation.mutate(result.data);
  }

  const requestError =
    mutation.error instanceof ApiClientError && mutation.error.status === 401
      ? t("errors.invalidCredentials")
      : mutation.error instanceof ApiClientError && mutation.error.status === 429
        ? t("errors.rateLimited")
        : mutation.error
          ? t("errors.requestFailed")
          : undefined;

  return (
    <AuthPageShell
      title={t("loginTitle")}
      description={t("loginDescription")}
      footer={
        <Link className={authLinkClass} href="/">
          {t("backToMarketplace")}
        </Link>
      }
    >
      <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
        <FieldGroup>
          <FormInput
            control={form.control}
            name="email"
            label={t("email")}
            requiredIndicator
            required
            autoComplete="username"
            type="email"
            placeholder="admin@example.com"
          />
          <FormPasswordInput
            control={form.control}
            name="password"
            label={t("password")}
            requiredIndicator
            required
            autoComplete="current-password"
          />
          <FormInputOTP
            control={form.control}
            name="code"
            label={t("authenticatorCode")}
            requiredIndicator
            required
            maxLength={6}
            inputMode="numeric"
            autoComplete="one-time-code"
          />
        </FieldGroup>
        {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t("submitting") : t("signIn")}
        </Button>
      </form>
    </AuthPageShell>
  );
}
