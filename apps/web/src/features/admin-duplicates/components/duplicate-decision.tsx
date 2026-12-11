"use client";

import { useId } from "react";
import { ApiClientError } from "@repo/api-client";
import {
  duplicateAppealDecisionSchema,
  duplicateCandidateDecisionSchema,
  duplicateStartReviewSchema,
  type DuplicateAppealDecision,
  type DuplicateCandidateDecision,
  type DuplicateComparisonListing,
  type DuplicateStartReview,
} from "@repo/contracts";
import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { adminDuplicatesApi } from "../lib/admin-duplicates-api";
import { eligibleDuplicateListings } from "../lib/decision-options";
import type { DuplicateSuccess } from "./admin-duplicates-workspace";

export type DecisionContext =
  | { kind: "candidate"; onSuccess: (message: DuplicateSuccess) => void }
  | { kind: "appeal"; appealId: string; onSuccess: (message: DuplicateSuccess) => void };

type FormValues = { action: string; listingId: string; outcome: string; reason: string };
type Request =
  | { kind: "start"; input: DuplicateStartReview }
  | { kind: "candidate"; input: DuplicateCandidateDecision }
  | { kind: "appeal"; appealId: string; input: DuplicateAppealDecision };

export function DuplicateDecision({
  candidateId,
  listings,
  decision,
}: {
  candidateId: string;
  listings: [DuplicateComparisonListing, DuplicateComparisonListing];
  decision: DecisionContext;
}) {
  const t = useTranslations("AdminDuplicates");
  const id = useId();
  const queryClient = useQueryClient();
  const form = useForm<FormValues>({
    defaultValues: { action: "", listingId: "", outcome: "", reason: "" },
  });
  const action = useWatch({ control: form.control, name: "action" });
  const needsListing = action === "START_REVIEW" || action === "DUPLICATE";
  const eligible = needsListing ? eligibleDuplicateListings(listings, action) : [];
  const mutationKey = ["admin-duplicates", "decision", candidateId];
  const pending = useIsMutating({ mutationKey }) > 0;
  const mutation = useMutation({
    mutationKey,
    mutationFn: async (request: Request) => {
      if (request.kind === "start") await adminDuplicatesApi.startReview(candidateId, request.input);
      else if (request.kind === "candidate") await adminDuplicatesApi.resolveCandidate(candidateId, request.input);
      else await adminDuplicatesApi.resolveAppeal(request.appealId, request.input);
    },
    onSuccess: async (_result, request) => {
      decision.onSuccess(
        request.kind === "start"
          ? "reviewStarted"
          : request.kind === "candidate"
            ? "candidateSuccess"
            : "appealSuccess",
      );
      form.reset();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-duplicates"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-listings"] }),
      ]);
    },
  });

  const submit = (values: FormValues) => {
    mutation.reset();
    form.clearErrors();
    if (!values.action) {
      form.setError("action", { message: t("actionRequired") });
      return;
    }
    if (needsListing && !eligible.some((listing) => listing.id === values.listingId)) {
      form.setError("listingId", { message: t("listingRequired") });
      return;
    }
    if (!values.reason.trim() || values.reason.trim().length > 500) {
      form.setError("reason", { message: t("reasonRequired") });
      return;
    }
    if (decision.kind === "candidate") {
      if (values.action === "START_REVIEW") {
        const parsed = duplicateStartReviewSchema.safeParse({
          listingId: values.listingId,
          reason: values.reason,
        });
        if (parsed.success) mutation.mutate({ kind: "start", input: parsed.data });
        else form.setError("listingId", { message: t("listingRequired") });
        return;
      }
      const parsed = duplicateCandidateDecisionSchema.safeParse({
        status: values.action,
        reason: values.reason,
        ...(values.action === "DUPLICATE" ? { listingId: values.listingId } : {}),
      });
      if (parsed.success) mutation.mutate({ kind: "candidate", input: parsed.data });
      else form.setError("action", { message: t("actionRequired") });
      return;
    }
    const parsed = duplicateAppealDecisionSchema.safeParse({
      status: values.action,
      reason: values.reason,
      ...(values.action === "OVERTURNED" ? { outcome: values.outcome } : {}),
    });
    if (parsed.success) mutation.mutate({ kind: "appeal", appealId: decision.appealId, input: parsed.data });
    else
      form.setError(values.action === "OVERTURNED" ? "outcome" : "action", {
        message: t(values.action === "OVERTURNED" ? "outcomeRequired" : "actionRequired"),
      });
  };

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-4 border-t border-border pt-4">
      <div className="space-y-1">
        <h4 className="text-sm font-semibold">
          {t(decision.kind === "candidate" ? "candidateDecisionTitle" : "appealDecisionTitle")}
        </h4>
        <p className="text-sm text-muted-foreground">
          {t(decision.kind === "candidate" ? "candidateDecisionHelp" : "appealDecisionHelp")}
        </p>
      </div>
      {mutation.error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            {t(
              mutation.error instanceof ApiClientError && [401, 403].includes(mutation.error.status)
                ? "permissionRequired"
                : mutation.error instanceof ApiClientError && [404, 409].includes(mutation.error.status)
                  ? "decisionUnavailable"
                  : "decisionFailed",
            )}
          </AlertDescription>
        </Alert>
      )}
      <label htmlFor={`${id}-action`} className="grid gap-1 text-sm font-medium">
        {t("actionLabel")}
        <NativeSelect
          id={`${id}-action`}
          className="w-full max-w-full"
          disabled={pending}
          aria-invalid={Boolean(form.formState.errors.action)}
          aria-describedby={form.formState.errors.action ? `${id}-action-error` : undefined}
          {...form.register("action", {
            onChange: () => {
              form.setValue("listingId", "");
              form.clearErrors();
            },
          })}
        >
          <NativeSelectOption value="">{t("chooseAction")}</NativeSelectOption>
          {decision.kind === "candidate" ? (
            <>
              <NativeSelectOption value="START_REVIEW">{t("startDuplicateReview")}</NativeSelectOption>
              <NativeSelectOption value="DUPLICATE">{t("candidateStatuses.DUPLICATE")}</NativeSelectOption>
              <NativeSelectOption value="NOT_DUPLICATE">{t("candidateStatuses.NOT_DUPLICATE")}</NativeSelectOption>
              <NativeSelectOption value="AUTHORIZED_CO_LISTING">
                {t("candidateStatuses.AUTHORIZED_CO_LISTING")}
              </NativeSelectOption>
            </>
          ) : (
            <>
              <NativeSelectOption value="UPHELD">{t("appealStatuses.UPHELD")}</NativeSelectOption>
              <NativeSelectOption value="OVERTURNED">{t("appealStatuses.OVERTURNED")}</NativeSelectOption>
            </>
          )}
        </NativeSelect>
      </label>
      {form.formState.errors.action && (
        <p id={`${id}-action-error`} role="alert" className="text-sm text-destructive">
          {form.formState.errors.action.message}
        </p>
      )}
      {needsListing && (
        <div className="space-y-1">
          <label htmlFor={`${id}-listing`} className="grid gap-1 text-sm font-medium">
            {t(action === "START_REVIEW" ? "listingToReview" : "listingToReject")}
            <NativeSelect
              id={`${id}-listing`}
              className="w-full max-w-full"
              disabled={pending || eligible.length === 0}
              aria-invalid={Boolean(form.formState.errors.listingId)}
              aria-describedby={form.formState.errors.listingId ? `${id}-listing-error` : undefined}
              {...form.register("listingId", { onChange: () => form.clearErrors("listingId") })}
            >
              <NativeSelectOption value="">{t("chooseListing")}</NativeSelectOption>
              {eligible.map((listing) => (
                <NativeSelectOption key={listing.id} value={listing.id}>
                  {listing.title} ({listing.id})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <p className="text-sm text-muted-foreground">
            {t(
              eligible.length === 0
                ? action === "START_REVIEW"
                  ? "noPublishedListing"
                  : "noRejectableListing"
                : action === "START_REVIEW"
                  ? "startReviewWarning"
                  : "duplicateWarning",
            )}
          </p>
          {form.formState.errors.listingId && (
            <p id={`${id}-listing-error`} role="alert" className="text-sm text-destructive">
              {form.formState.errors.listingId.message}
            </p>
          )}
        </div>
      )}
      {decision.kind === "appeal" && action === "OVERTURNED" && (
        <div className="space-y-1">
          <label htmlFor={`${id}-outcome`} className="grid gap-1 text-sm font-medium">
            {t("appealOutcome")}
            <NativeSelect
              id={`${id}-outcome`}
              className="w-full max-w-full"
              disabled={pending}
              aria-invalid={Boolean(form.formState.errors.outcome)}
              aria-describedby={form.formState.errors.outcome ? `${id}-outcome-error` : undefined}
              {...form.register("outcome", { onChange: () => form.clearErrors("outcome") })}
            >
              <NativeSelectOption value="">{t("chooseOutcome")}</NativeSelectOption>
              <NativeSelectOption value="NOT_DUPLICATE">{t("candidateStatuses.NOT_DUPLICATE")}</NativeSelectOption>
              <NativeSelectOption value="AUTHORIZED_CO_LISTING">
                {t("candidateStatuses.AUTHORIZED_CO_LISTING")}
              </NativeSelectOption>
            </NativeSelect>
          </label>
          <p className="text-sm text-muted-foreground">{t("overturnWarning")}</p>
          {form.formState.errors.outcome && (
            <p id={`${id}-outcome-error`} role="alert" className="text-sm text-destructive">
              {form.formState.errors.outcome.message}
            </p>
          )}
        </div>
      )}
      <label htmlFor={`${id}-reason`} className="grid gap-1 text-sm font-medium">
        {t("reasonLabel")}
        <Textarea
          id={`${id}-reason`}
          rows={3}
          maxLength={500}
          disabled={pending}
          aria-invalid={Boolean(form.formState.errors.reason)}
          aria-describedby={form.formState.errors.reason ? `${id}-reason-error` : undefined}
          {...form.register("reason", { onChange: () => form.clearErrors("reason") })}
        />
      </label>
      {form.formState.errors.reason && (
        <p id={`${id}-reason-error`} role="alert" className="text-sm text-destructive">
          {form.formState.errors.reason.message}
        </p>
      )}
      <Button type="submit" disabled={pending || (needsListing && eligible.length === 0)}>
        {t(pending ? "savingDecision" : "confirmDecision")}
      </Button>
    </form>
  );
}
