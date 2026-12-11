"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { adminLoginSchema, loginSchema, type AdminLoginInput } from "@repo/contracts";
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
  const [codeSent, setCodeSent] = useState(false);
  const [resumeError, setResumeError] = useState(false);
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
  const codeMutation = useMutation({
    mutationFn: adminAuthApi.requestCode,
    onSuccess: () => {
      form.resetField("code");
      setCodeSent(true);
    },
  });
  const resumeMutation = useMutation({
    mutationFn: () => adminAuthApi.refresh({ activity: true }),
    meta: { showSuccessToast: false },
    onSuccess: () => {
      router.replace("/admin");
      router.refresh();
    },
    onError: (error: unknown) => {
      sessionStorage.removeItem("admin-resume-attempted");
      if (!(error instanceof ApiClientError) || error.status !== 401) setResumeError(true);
    },
  });
  const resumeAdminSession = resumeMutation.mutate;
  useEffect(() => {
    if (
      new URLSearchParams(window.location.search).get("resume") !== "1" ||
      sessionStorage.getItem("admin-resume-attempted")
    )
      return;
    sessionStorage.setItem("admin-resume-attempted", "1");
    resumeAdminSession();
  }, [resumeAdminSession, router]);

  function submit(values: AdminLoginInput) {
    form.clearErrors();
    mutation.reset();
    codeMutation.reset();
    const result = codeSent ? adminLoginSchema.safeParse(values) : loginSchema.safeParse(values);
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

    if (codeSent) {
      const login = adminLoginSchema.safeParse(values);
      if (login.success) mutation.mutate(login.data);
    } else {
      codeMutation.mutate({ email: values.email, password: values.password });
    }
  }

  const error = mutation.error ?? codeMutation.error;
  const requestError =
    error instanceof ApiClientError && error.status === 401
      ? t("errors.invalidCredentials")
      : error instanceof ApiClientError && error.status === 429
        ? t("errors.rateLimited")
        : error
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
            readOnly={codeSent}
          />
          <FormPasswordInput
            control={form.control}
            name="password"
            label={t("password")}
            requiredIndicator
            required
            autoComplete="current-password"
            readOnly={codeSent}
          />
          {codeSent && (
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
          )}
        </FieldGroup>
        {codeSent && !codeMutation.isError && <AuthMessage variant="success">{t("codeSent")}</AuthMessage>}
        {(requestError || resumeError) && (
          <AuthMessage variant="error">{requestError ?? t("errors.requestFailed")}</AuthMessage>
        )}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={resumeMutation.isPending || mutation.isPending || codeMutation.isPending}
        >
          {resumeMutation.isPending || mutation.isPending || codeMutation.isPending
            ? t("submitting")
            : codeSent
              ? t("signIn")
              : t("sendCode")}
        </Button>
        {codeSent && (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending || codeMutation.isPending}
              onClick={() => {
                mutation.reset();
                codeMutation.mutate({
                  email: form.getValues("email"),
                  password: form.getValues("password"),
                });
              }}
            >
              {t("resendCode")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={mutation.isPending || codeMutation.isPending}
              onClick={() => {
                setCodeSent(false);
                form.resetField("code");
                mutation.reset();
                codeMutation.reset();
              }}
            >
              {t("changeCredentials")}
            </Button>
          </div>
        )}
      </form>
    </AuthPageShell>
  );
}
