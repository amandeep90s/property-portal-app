"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type LoginInput, loginSchema, type LoginWithCodeInput, loginWithCodeSchema } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
import { FormInputOTP } from "@/components/form/form-input-otp";
import { FormPasswordInput } from "@/components/form/form-password-input";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { authLinkClass } from "@/features/auth/lib/auth-styles";
import { authSessionQueryKey } from "@/features/auth/lib/use-auth-session-query";
import { getEmailError, getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

export function LoginForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [credentials, setCredentials] = useState<LoginInput | null>(null);
  const codeSent = credentials !== null;
  const form = useForm<LoginWithCodeInput>({
    defaultValues: { email: "", password: "", code: "" },
  });
  const mutation = useMutation({
    mutationFn: authApi.loginWithCode,
    onSuccess: (session) => {
      setCredentials(null);
      form.reset();
      queryClient.setQueryData(authSessionQueryKey, session);
      router.replace("/dashboard");
      router.refresh();
    },
  });
  const codeMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (_data, input) => {
      setCredentials(input);
      form.reset();
    },
  });

  function submit(values: LoginWithCodeInput) {
    form.clearErrors();
    mutation.reset();
    codeMutation.reset();
    const result = credentials
      ? loginWithCodeSchema.safeParse({ ...credentials, code: values.code })
      : loginSchema.safeParse(values);
    if (!result.success) {
      const emailIssue = getFieldIssue(result.error.issues, "email");
      const passwordIssue = getFieldIssue(result.error.issues, "password");
      const codeIssue = getFieldIssue(result.error.issues, "code");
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
          message: getPasswordError(
            passwordIssue,
            {
              required: t("validation.passwordRequired"),
              tooShort: t("validation.passwordRequired"),
              tooLong: t("validation.passwordTooLong"),
            },
            true,
          ),
        });
      }
      if (codeIssue) form.setError("code", { message: t("validation.codeRequired") });
      return;
    }

    if (credentials) {
      const login = loginWithCodeSchema.safeParse(result.data);
      if (login.success) mutation.mutate(login.data);
    } else {
      const login = loginSchema.safeParse(result.data);
      if (login.success) codeMutation.mutate(login.data);
    }
  }

  const error = mutation.error ?? codeMutation.error;
  const requestError = error
    ? error instanceof ApiClientError && error.status === 401
      ? t("errors.invalidCredentials")
      : error instanceof ApiClientError && error.status === 429
        ? t("errors.rateLimited")
        : t("requestFailed")
    : undefined;
  const isPending = mutation.isPending || codeMutation.isPending;

  return (
    <AuthPageShell
      title={t("title.login")}
      description={t("description.login")}
      footer={
        <p>
          {t("footer.newHere")}{" "}
          <Link className={authLinkClass} href="/register">
            {t("links.register")}
          </Link>
        </p>
      }
    >
      <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4">
        <FieldGroup>
          {codeSent ? (
            <FormInputOTP
              control={form.control}
              name="code"
              label={t("emailCode")}
              requiredIndicator
              required
              maxLength={6}
              inputMode="numeric"
              autoComplete="one-time-code"
            />
          ) : (
            <>
              <FormInput
                control={form.control}
                name="email"
                label={t("email")}
                requiredIndicator
                required
                autoComplete="email"
                type="email"
                placeholder="you@example.com"
              />
              <FormPasswordInput
                control={form.control}
                name="password"
                label={t("password")}
                requiredIndicator
                required
                autoComplete="current-password"
                labelAction={
                  <Link href="/forgot-password" className={authLinkClass}>
                    {t("links.forgot")}
                  </Link>
                }
              />
            </>
          )}
        </FieldGroup>
        {codeSent && !codeMutation.isError && <AuthMessage variant="success">{t("codeSent")}</AuthMessage>}
        {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? t("submitting") : codeSent ? t("submit.login") : t("sendCode")}
        </Button>
        {codeSent && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => {
                if (!credentials) return;
                mutation.reset();
                codeMutation.mutate(credentials);
              }}
            >
              {t("resendCode")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={isPending}
              onClick={() => {
                setCredentials(null);
                form.reset();
                mutation.reset();
                codeMutation.reset();
              }}
            >
              {t("changeCredentials")}
            </Button>
          </div>
        )}
        {!codeSent && codeMutation.isError && (
          <p className="text-center text-sm">
            <Link className={authLinkClass} href="/verify-email">
              {t("submit.resendVerification")}
            </Link>
          </p>
        )}
      </form>
    </AuthPageShell>
  );
}
