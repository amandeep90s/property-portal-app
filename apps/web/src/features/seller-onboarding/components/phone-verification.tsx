"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiClientError } from "@repo/api-client";
import { phoneVerificationConfirmSchema, phoneVerificationRequestSchema } from "@repo/contracts";
import { FormCheckbox } from "@/components/form/form-checkbox";
import { FormInput } from "@/components/form/form-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { isOwnFormFieldName } from "@/lib/is-own-form-field-name";
import { sellerOnboardingApi } from "../lib/seller-onboarding-api";

type RequestFormValues = {
  phone: string;
  whatsappOptIn: boolean;
};

type CodeFormValues = {
  code: string;
};

export function PhoneVerification() {
  const t = useTranslations("SellerOnboarding");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [requestId, setRequestId] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [requestedPhone, setRequestedPhone] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const requestForm = useForm<RequestFormValues>({
    defaultValues: { phone: "", whatsappOptIn: false },
  });
  const codeForm = useForm<CodeFormValues>({ defaultValues: { code: "" } });
  const { clearErrors: clearRequestErrors, subscribe: subscribeRequest } = requestForm;
  const { clearErrors: clearCodeErrors, subscribe: subscribeCode } = codeForm;

  const requestMutation = useMutation({
    mutationFn: (input: z.infer<typeof phoneVerificationRequestSchema>) =>
      sellerOnboardingApi.requestPhoneVerification(input),
    onSuccess: ({ requestId: id, expiresAt: expiry }, input) => {
      setRequestId(id);
      setExpiresAt(expiry);
      setRequestedPhone(input.phone);
      codeForm.reset({ code: "" });
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.status === 409) setVerified(true);
    },
  });
  const verifyMutation = useMutation({
    mutationFn: (input: z.infer<typeof phoneVerificationConfirmSchema>) =>
      sellerOnboardingApi.verifyPhoneVerification(input),
    onSuccess: async () => {
      setVerified(true);
      setRequestId(null);
      await queryClient.invalidateQueries({ queryKey: ["seller-verifications"] });
    },
  });
  const resetRequestMutation = requestMutation.reset;
  const resetVerifyMutation = verifyMutation.reset;
  useEffect(() => {
    const unsubscribeRequest = subscribeRequest({
      formState: { values: true },
      callback: ({ name, values }) => {
        if (isOwnFormFieldName(name, values)) {
          clearRequestErrors(name);
          resetRequestMutation();
        }
      },
    });
    const unsubscribeCode = subscribeCode({
      formState: { values: true },
      callback: ({ name, values }) => {
        if (isOwnFormFieldName(name, values)) {
          clearCodeErrors(name);
          resetVerifyMutation();
        }
      },
    });
    return () => {
      unsubscribeRequest();
      unsubscribeCode();
    };
  }, [clearCodeErrors, clearRequestErrors, resetRequestMutation, resetVerifyMutation, subscribeCode, subscribeRequest]);

  function submitPhone(values: RequestFormValues) {
    requestForm.clearErrors();
    resetRequestMutation();
    const parsed = phoneVerificationRequestSchema.safeParse({
      phone: values.phone.trim(),
      whatsappOptIn: values.whatsappOptIn ? true : false,
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "phone") {
          requestForm.setError("phone", { message: t("invalidPhone") });
        } else {
          requestForm.setError("whatsappOptIn", { message: t("optInRequired") });
        }
      }
      return;
    }
    requestMutation.mutate(parsed.data);
  }

  function submitCode(values: CodeFormValues) {
    if (!requestId) return;
    codeForm.clearErrors();
    resetVerifyMutation();
    const parsed = phoneVerificationConfirmSchema.safeParse({
      requestId,
      code: values.code.trim(),
    });
    if (!parsed.success) {
      codeForm.setError("code", { message: t("invalidCodeFormat") });
      return;
    }
    verifyMutation.mutate(parsed.data);
  }

  function resendCode() {
    const whatsappOptIn = requestForm.getValues("whatsappOptIn");
    if (!requestedPhone || !whatsappOptIn) return;

    resetRequestMutation();
    resetVerifyMutation();
    requestMutation.mutate({ phone: requestedPhone, whatsappOptIn });
  }

  const requestError =
    requestMutation.error instanceof ApiClientError && requestMutation.error.status === 429
      ? t("rateLimited")
      : requestMutation.error && !verified
        ? t("requestFailed")
        : undefined;
  const codeError =
    verifyMutation.error instanceof ApiClientError && verifyMutation.error.status === 401
      ? t("codeRejected")
      : verifyMutation.isError
        ? t("requestFailed")
        : undefined;

  return (
    <Card className="overflow-hidden rounded-xl border-border shadow-none">
      <CardHeader className="border-b border-border px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">{t("phoneTitle")}</h2>
        <CardDescription>{t("phoneDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
        <p className="text-sm leading-6 text-muted-foreground">{t("phoneStatusLimitation")}</p>
        {verified ? (
          <Alert>
            <AlertDescription>{t("phoneVerified")}</AlertDescription>
          </Alert>
        ) : requestId ? (
          <form noValidate onSubmit={codeForm.handleSubmit(submitCode)} className="space-y-5">
            <p className="text-sm leading-6 text-muted-foreground">{t("codeSent", { phone: requestedPhone ?? "" })}</p>
            {expiresAt && (
              <p className="text-xs text-muted-foreground">
                {t("codeExpiry", { time: new Date(expiresAt).toLocaleTimeString(locale) })}
              </p>
            )}
            <FieldGroup>
              <FormInput
                control={codeForm.control}
                name="code"
                label={t("codeLabel")}
                required
                requiredIndicator
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                disabled={verifyMutation.isPending || requestMutation.isPending}
              />
            </FieldGroup>
            {(requestError || codeError) && (
              <Alert variant="destructive">
                <AlertDescription>{requestError ?? codeError}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" disabled={verifyMutation.isPending || requestMutation.isPending}>
                {verifyMutation.isPending ? t("verifying") : t("verifyCode")}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={verifyMutation.isPending || requestMutation.isPending}
                onClick={resendCode}
              >
                {requestMutation.isPending ? t("sendingCode") : t("resendCode")}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={verifyMutation.isPending || requestMutation.isPending}
                onClick={() => {
                  setRequestId(null);
                  setExpiresAt(null);
                  setRequestedPhone(null);
                  resetRequestMutation();
                  resetVerifyMutation();
                  requestForm.reset({ phone: "", whatsappOptIn: false });
                  codeForm.reset({ code: "" });
                }}
              >
                {t("useDifferentNumber")}
              </Button>
            </div>
          </form>
        ) : (
          <form noValidate onSubmit={requestForm.handleSubmit(submitPhone)} className="space-y-5">
            <FieldGroup>
              <FormInput
                control={requestForm.control}
                name="phone"
                label={t("phoneLabel")}
                description={t("phoneHint")}
                required
                requiredIndicator
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+919876543210"
                disabled={requestMutation.isPending}
              />
              <FormCheckbox
                control={requestForm.control}
                name="whatsappOptIn"
                label={t("whatsappOptIn")}
                description={t("whatsappOptInDescription")}
                requiredIndicator
                disabled={requestMutation.isPending}
              />
            </FieldGroup>
            {requestError && (
              <Alert variant="destructive">
                <AlertDescription>{requestError}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={requestMutation.isPending}>
              {requestMutation.isPending ? t("sendingCode") : t("sendCode")}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
