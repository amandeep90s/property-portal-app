"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { loginSchema, type LoginInput } from "@repo/contracts";
import { Button } from "@/components/ui/button";
import { AuthFormField } from "@/features/auth/components/auth-form-field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { authApi } from "@/features/auth/lib/auth-api";
import { getEmailError, getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

export function LoginForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const form = useForm<LoginInput>({
    defaultValues: { email: "", password: "" },
  });
  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: () => {
      router.replace("/");
      router.refresh();
    },
  });

  function submit(values: LoginInput) {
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

    form.clearErrors();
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
          <Link className="font-medium text-foreground underline-offset-4 hover:underline" href="/register">
            {t("links.register")}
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
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="password" className="text-sm font-medium">
              {t("password")}
            </label>
            <Link
              href="/forgot-password"
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {t("links.forgot")}
            </Link>
          </div>
          <AuthFormField
            id="password"
            type="password"
            autoComplete="current-password"
            registration={form.register("password", {
              onChange: () => form.clearErrors("password"),
            })}
            error={form.formState.errors.password?.message}
          />
        </div>
        {requestError && <AuthMessage variant="error">{requestError}</AuthMessage>}
        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? t("submitting") : t("submit.login")}
        </Button>
      </form>
    </AuthPageShell>
  );
}
