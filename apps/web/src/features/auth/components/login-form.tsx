"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type LoginInput, loginSchema } from "@repo/contracts";
import { FormInput } from "@/components/form/form-input";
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
  const form = useForm<LoginInput>({
    defaultValues: { email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (session) => {
      form.reset();
      queryClient.setQueryData(authSessionQueryKey, session);
      router.replace("/dashboard");
      router.refresh();
    },
  });

  function submit(values: LoginInput) {
    form.clearErrors();
    mutation.reset();
    const result = loginSchema.safeParse(values);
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
      return;
    }

    mutation.mutate(result.data);
  }

  const requestError =
    mutation.error instanceof ApiClientError && mutation.error.status === 401
      ? t("errors.invalidCredentials")
      : mutation.error
        ? t("requestFailed")
        : undefined;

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
        </FieldGroup>
        {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t("submitting") : t("submit.login")}
        </Button>
        {mutation.isError && (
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
