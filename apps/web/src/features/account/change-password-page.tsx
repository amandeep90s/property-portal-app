"use client";

import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { ApiClientError } from "@repo/api-client";
import { changePasswordSchema } from "@repo/contracts";
import { FormPasswordInput } from "@/components/form/form-password-input";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { authApi } from "@/features/auth/lib/auth-api";
import { getFieldIssue, getPasswordError } from "@/features/auth/lib/validation";

type FormValues = { currentPassword: string; newPassword: string; confirmPassword: string };

export function ChangePasswordPage({
  changePassword = authApi.changePassword,
  backHref = "/account/settings",
  admin = false,
}: Readonly<{
  changePassword?: typeof authApi.changePassword;
  backHref?: string;
  admin?: boolean;
}>) {
  const PageContainer = admin ? "div" : "main";
  const pageClassName = admin
    ? "flex w-full flex-col gap-7"
    : "flex w-full flex-col gap-7 px-4 py-8 sm:px-6 sm:py-10 lg:px-8";
  const t = useTranslations("ChangePassword");
  const authT = useTranslations("Auth");
  const form = useForm<FormValues>({
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => form.reset(),
  });

  function submit(values: FormValues) {
    form.clearErrors();
    mutation.reset();
    const result = changePasswordSchema.safeParse(values);
    if (!result.success) {
      const currentIssue = getFieldIssue(result.error.issues, "currentPassword");
      const newIssue = getFieldIssue(result.error.issues, "newPassword");
      if (currentIssue) {
        form.setError("currentPassword", {
          message: getPasswordError(
            currentIssue,
            {
              required: authT("validation.passwordRequired"),
              tooShort: authT("validation.passwordTooShort"),
              tooLong: authT("validation.passwordTooLong"),
            },
            true,
          ),
        });
      }
      if (newIssue) {
        form.setError("newPassword", {
          message: getPasswordError(newIssue, {
            required: authT("validation.passwordRequired"),
            tooShort: authT("validation.passwordTooShort"),
            tooLong: authT("validation.passwordTooLong"),
            complexity: authT("validation.passwordComplexity"),
          }),
        });
      }
    }
    if (values.newPassword !== values.confirmPassword) {
      form.setError("confirmPassword", { message: authT("validation.passwordMismatch") });
    }
    if (!result.success || values.newPassword !== values.confirmPassword) return;
    mutation.mutate(result.data);
  }

  const error =
    mutation.error instanceof ApiClientError && mutation.error.status === 400
      ? t("incorrectPassword")
      : mutation.error instanceof ApiClientError && mutation.error.status === 401
        ? t("sessionExpired")
        : mutation.error
          ? t("requestFailed")
          : undefined;

  return (
    <PageContainer className={pageClassName}>
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{t("description")}</p>
      </header>
      <Card className="w-full max-w-xl">
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <CardDescription>{t("sessionNotice")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            <FieldGroup>
              <FormPasswordInput
                control={form.control}
                name="currentPassword"
                label={t("currentPassword")}
                requiredIndicator
                required
                autoComplete="current-password"
              />
              <FormPasswordInput
                control={form.control}
                name="newPassword"
                label={t("newPassword")}
                description={authT("passwordHint")}
                showRequirements
                requiredIndicator
                required
                autoComplete="new-password"
              />
              <FormPasswordInput
                control={form.control}
                name="confirmPassword"
                label={authT("confirmPassword")}
                requiredIndicator
                required
                autoComplete="new-password"
              />
            </FieldGroup>
            {mutation.isSuccess && <AuthMessage variant="success">{t("success")}</AuthMessage>}
            {error && <AuthMessage variant="error">{error}</AuthMessage>}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? authT("submitting") : t("submit")}
              </Button>
              <Link href={backHref} className={buttonVariants({ variant: "outline" })}>
                {t(admin ? "backToProfile" : "back")}
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
