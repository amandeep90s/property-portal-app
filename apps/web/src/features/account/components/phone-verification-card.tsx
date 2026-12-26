"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Headset,
  Phone,
  RotateCw,
  ShieldAlert,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import {
  normalizeIndianMobileNumber,
  type PhoneVerificationStatus,
  submitManualPhoneVerificationSchema,
} from "@repo/contracts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import { phoneVerificationApi } from "../lib/phone-verification-api";

type PhoneFormValues = {
  phoneNumber: string;
};

function formatTimestamp(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function statusBadgeVariant(status: PhoneVerificationStatus): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "VERIFIED":
      return "default";
    case "PENDING":
      return "secondary";
    case "REJECTED":
      return "destructive";
    case "NOT_SUBMITTED":
    default:
      return "outline";
  }
}

function statusIcon(status: PhoneVerificationStatus) {
  switch (status) {
    case "VERIFIED":
      return <CheckCircle2 className="size-3.5" aria-hidden="true" />;
    case "PENDING":
      return <Clock className="size-3.5" aria-hidden="true" />;
    case "REJECTED":
      return <XCircle className="size-3.5" aria-hidden="true" />;
    case "NOT_SUBMITTED":
    default:
      return <Phone className="size-3.5" aria-hidden="true" />;
  }
}

export function PhoneVerificationCard({ showHeading = true }: { showHeading?: boolean }) {
  const t = useTranslations("AccountPhoneVerification");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const statusQuery = useQuery({
    queryKey: ["phone-verification-status"],
    queryFn: phoneVerificationApi.getStatus,
  });

  const historyQuery = useQuery({
    queryKey: ["phone-verification-history"],
    queryFn: () => phoneVerificationApi.getHistory({ page: 1, pageSize: 5 }),
  });

  const form = useForm<PhoneFormValues>({
    defaultValues: { phoneNumber: "" },
  });

  const submitMutation = useMutation({
    mutationFn: phoneVerificationApi.submit,
    onSuccess: async () => {
      setEditing(false);
      form.reset({ phoneNumber: "" });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["phone-verification-status"] }),
        queryClient.invalidateQueries({ queryKey: ["phone-verification-history"] }),
      ]);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: phoneVerificationApi.cancel,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["phone-verification-status"] }),
        queryClient.invalidateQueries({ queryKey: ["phone-verification-history"] }),
      ]);
    },
  });

  function onSubmit(values: PhoneFormValues) {
    form.clearErrors();
    submitMutation.reset();
    const parsed = submitManualPhoneVerificationSchema.safeParse({
      phoneNumber: values.phoneNumber.trim(),
    });
    if (!parsed.success || !normalizeIndianMobileNumber(values.phoneNumber)) {
      form.setError("phoneNumber", { message: t("invalidPhone") });
      return;
    }
    submitMutation.mutate(parsed.data);
  }

  if (statusQuery.isPending) {
    return (
      <Card className="rounded-lg border-border/80 shadow-none">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-10 w-40" />
        </CardContent>
      </Card>
    );
  }

  if (statusQuery.isError) {
    return (
      <Alert variant="destructive">
        <TriangleAlert aria-hidden="true" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>{t("loadFailed")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void statusQuery.refetch()}>
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const data = statusQuery.data;
  const showForm = editing || data.status === "NOT_SUBMITTED" || data.status === "REJECTED";
  const submitError =
    submitMutation.error instanceof ApiClientError
      ? submitMutation.error.status === 429
        ? t("rateLimited")
        : submitMutation.error.message || t("submitFailed")
      : submitMutation.isError
        ? t("submitFailed")
        : null;

  return (
    <Card className="rounded-lg border-border/80 shadow-none">
      <CardHeader
        className={
          showHeading ? "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between" : "flex justify-end pb-0"
        }
      >
        {showHeading && (
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Phone className="size-4 text-muted-foreground" aria-hidden="true" />
              <span>{t("title")}</span>
            </CardTitle>
            <CardDescription>{t("description")}</CardDescription>
          </div>
        )}
        <Badge variant={statusBadgeVariant(data.status)} className="w-fit gap-1.5">
          {statusIcon(data.status)}
          <span>{t(`status.${data.status}`)}</span>
        </Badge>
      </CardHeader>

      <CardContent className="space-y-5">
        <Alert className="rounded-xl border-primary/15 bg-primary/[0.035]">
          <Headset className="size-4" aria-hidden="true" />
          <AlertTitle>{t("manualNoticeTitle")}</AlertTitle>
          <AlertDescription>{t("manualNoticeDescription")}</AlertDescription>
        </Alert>

        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="min-w-0 rounded-xl border border-border/70 bg-card p-4">
            <dt className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Phone className="size-3.5" aria-hidden="true" />
              {t("currentNumberLabel")}
            </dt>
            <dd className="break-all font-mono text-sm font-medium">
              {data.phoneNumberNormalized ?? data.phoneNumber ?? t("notProvided")}
            </dd>
          </div>
          <div className="min-w-0 rounded-xl border border-border/70 bg-card p-4">
            <dt className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {t("submittedAtLabel")}
            </dt>
            <dd className="text-sm font-medium">{formatTimestamp(data.submittedAt, locale) ?? t("notAvailable")}</dd>
          </div>
          <div className="min-w-0 rounded-xl border border-border/70 bg-card p-4">
            <dt className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <RotateCw className="size-3.5" aria-hidden="true" />
              {t("updatedAtLabel")}
            </dt>
            <dd className="text-sm font-medium">{formatTimestamp(data.updatedAt, locale) ?? t("notAvailable")}</dd>
          </div>
        </dl>

        {data.status === "REJECTED" && data.rejectionReason && (
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle>{t("rejectionReasonTitle")}</AlertTitle>
            <AlertDescription>{data.rejectionReason}</AlertDescription>
          </Alert>
        )}

        {data.status === "PENDING" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-4">
            <p className="text-sm text-muted-foreground">{t("pendingHint")}</p>
            {data.canCancel && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
              >
                {cancelMutation.isPending ? t("cancelling") : t("cancelRequest")}
              </Button>
            )}
          </div>
        )}

        {data.status === "VERIFIED" && !editing && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-4">
            <p className="text-sm text-muted-foreground">{t("verifiedHint")}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                form.setValue("phoneNumber", data.phoneNumberNormalized ?? "");
                setEditing(true);
              }}
            >
              {t("changeNumber")}
            </Button>
          </div>
        )}

        {showForm && data.canSubmit && (
          <form
            method="post"
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 rounded-lg border border-border/70 p-4"
          >
            {data.status === "VERIFIED" && (
              <Alert>
                <TriangleAlert className="size-4" aria-hidden="true" />
                <AlertDescription>{t("reverificationWarning")}</AlertDescription>
              </Alert>
            )}

            <Field>
              <FieldLabel htmlFor="phone-verification-input">{t("phoneLabel")}</FieldLabel>
              <Input
                id="phone-verification-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                {...form.register("phoneNumber")}
              />
              {form.formState.errors.phoneNumber?.message && (
                <FieldError>{form.formState.errors.phoneNumber.message}</FieldError>
              )}
              <p className="text-xs text-muted-foreground">{t("phoneHelp")}</p>
            </Field>

            {submitError && (
              <Alert variant="destructive">
                <TriangleAlert className="size-4" aria-hidden="true" />
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={submitMutation.isPending}>
                {submitMutation.isPending ? t("submitting") : t("submitButton")}
              </Button>
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    form.clearErrors();
                    submitMutation.reset();
                  }}
                >
                  {t("cancelEdit")}
                </Button>
              )}
            </div>
          </form>
        )}

        {historyQuery.data && historyQuery.data.items.length > 0 && (
          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-medium">{t("historyTitle")}</h3>
            <div className="divide-y divide-border/70 rounded-lg border border-border/70">
              {historyQuery.data.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium">{item.phoneNumberNormalized}</span>
                      <Badge variant="outline" className="text-xs">
                        {t(`requestStatus.${item.status}`)}
                      </Badge>
                    </div>
                    {item.rejectionReason && <p className="text-xs text-destructive">{item.rejectionReason}</p>}
                  </div>
                  <span className="text-xs text-muted-foreground">{formatTimestamp(item.createdAt, locale)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
