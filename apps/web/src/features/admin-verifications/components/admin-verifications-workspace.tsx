"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useForm } from "react-hook-form";

import { type AdminVerificationQueueResponse, adminVerificationRejectSchema } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { unwrapApiAction } from "@/lib/api-action-result";

import {
  decideAdminVerificationAction,
  getAdminVerificationsAction,
  openReviewDocumentAction,
} from "../lib/admin-verifications-actions";

type Verification = AdminVerificationQueueResponse["items"][number];

export function AdminVerificationsWorkspace({ documentError }: { documentError: boolean }) {
  const t = useTranslations("AdminVerifications");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["admin-verifications", page],
    queryFn: async () => unwrapApiAction(await getAdminVerificationsAction({ page, pageSize: 20 })),
    retry: false,
  });

  if (query.isPending) {
    return (
      <div role="status" aria-label={t("loading")} className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-xl" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription className="flex flex-wrap items-center gap-3">
          <span>{t("requestFailed")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <div className="space-y-4">
      {documentError && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{t("documentFailed")}</AlertDescription>
        </Alert>
      )}
      {query.data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data.items.map((item) => (
            <VerificationCard key={item.id} item={item} />
          ))}
        </div>
      )}
      <nav className="flex flex-wrap items-center justify-between gap-3" aria-label={t("pagination")}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page === 1}
          onClick={() => setPage((value) => value - 1)}
        >
          {t("previous")}
        </Button>
        <span className="text-sm text-muted-foreground">{t("page", { page })}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!query.data.hasMore}
          onClick={() => setPage((value) => value + 1)}
        >
          {t("next")}
        </Button>
      </nav>
    </div>
  );
}

function VerificationCard({ item }: { item: Verification }) {
  const t = useTranslations("AdminVerifications");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [confirmed, setConfirmed] = useState(false);
  const form = useForm<{ reason: string }>({ defaultValues: { reason: "" } });
  const mutation = useMutation({
    mutationFn: async ({ decision, reason }: { decision: "start-review" | "approve" | "reject"; reason?: string }) =>
      unwrapApiAction(await decideAdminVerificationAction({ id: item.id, decision, reason })),
    onSuccess: async () => {
      setConfirmed(false);
      form.reset();
      await queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
    },
  });
  const reject = form.handleSubmit(({ reason }) => {
    const parsed = adminVerificationRejectSchema.safeParse({ reason });
    if (!parsed.success) {
      form.setError("reason", { message: t("reasonRequired") });
      return;
    }
    mutation.mutate({ decision: "reject", reason: parsed.data.reason });
  });

  return (
    <Card className="min-w-0 border-border/70 bg-card shadow-none">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="space-y-2">
          <h2 className="wrap-break-word font-heading text-xl font-medium tracking-tight">
            {item.userName || item.username || item.userId}
          </h2>
          {item.username && item.userName && <p className="text-sm text-muted-foreground">@{item.username}</p>}
        </div>
        <dl className="grid gap-x-5 gap-y-4 border-y border-border/70 py-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">{t("accountTypes")}</dt>
            <dd className="mt-1">
              {item.capabilities.length
                ? item.capabilities.map((role) => t(`capabilities.${role}`)).join(", ")
                : t("notAvailable")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("type")}</dt>
            <dd className="mt-1">{t(`types.${item.verificationType}`)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("status")}</dt>
            <dd className="mt-1">{t(`statuses.${item.status}`)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("location")}</dt>
            <dd className="mt-1">
              {item.location
                ? `${item.location.cityName}, ${item.location.stateCode}, ${item.location.countryCode}`
                : t("notAvailable")}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("submitted")}</dt>
            <dd className="mt-1">
              {item.submittedAt
                ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
                    new Date(item.submittedAt),
                  )
                : t("notAvailable")}
            </dd>
          </div>
        </dl>
        {mutation.isError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{t("decisionFailed")}</AlertDescription>
          </Alert>
        )}
        {item.status === "PENDING" ? (
          <Button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ decision: "start-review" })}
          >
            {mutation.isPending ? t("working") : t("startReview")}
          </Button>
        ) : (
          <div className="space-y-4 border-t border-border/70 pt-4">
            <form action={openReviewDocumentAction}>
              <input type="hidden" name="id" value={item.id} />
              <OpenDocumentButton />
            </form>
            {item.verificationType === "IDENTITY" && (
              <div className="space-y-2">
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.currentTarget.checked)}
                  />
                  <span>{t("confirmReviewed")}</span>
                </label>
                <Button
                  type="button"
                  disabled={!confirmed || mutation.isPending}
                  onClick={() => mutation.mutate({ decision: "approve" })}
                >
                  {mutation.isPending ? t("working") : t("approve")}
                </Button>
              </div>
            )}
            <form method="post" onSubmit={reject} className="space-y-2">
              <Label htmlFor={`reason-${item.id}`}>{t("reason")}</Label>
              <Textarea
                id={`reason-${item.id}`}
                maxLength={500}
                {...form.register("reason")}
                aria-invalid={Boolean(form.formState.errors.reason)}
                aria-describedby={form.formState.errors.reason ? `reason-error-${item.id}` : undefined}
              />
              {form.formState.errors.reason && (
                <p id={`reason-error-${item.id}`} role="alert" className="text-sm text-destructive">
                  {form.formState.errors.reason.message}
                </p>
              )}
              <Button type="submit" variant="destructive" disabled={mutation.isPending}>
                {mutation.isPending ? t("working") : t("reject")}
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function OpenDocumentButton() {
  const t = useTranslations("AdminVerifications");
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" disabled={pending}>
      {pending ? t("opening") : t("openDocument")}
    </Button>
  );
}
