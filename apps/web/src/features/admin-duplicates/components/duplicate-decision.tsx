"use client";

import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import {
  type DuplicateAppealDecision,
  duplicateAppealDecisionSchema,
  type DuplicateCandidateDecision,
  duplicateCandidateDecisionSchema,
  type DuplicateComparisonListing,
  type DuplicateStartReview,
  duplicateStartReviewSchema,
} from "@repo/contracts";
import { FormCombobox } from "@/components/form/form-combobox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
  const comboT = useTranslations("Combobox");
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
    <form
      method="post"
      noValidate
      onSubmit={form.handleSubmit(submit)}
      className="space-y-5 border-t border-border/70 pt-5"
    >
      <div className="space-y-1">
        <h4 className="font-heading text-lg font-medium tracking-tight">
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
      <FormCombobox
        control={form.control}
        name="action"
        label={t("actionLabel")}
        options={
          decision.kind === "candidate"
            ? [
                { value: "", label: t("chooseAction") },
                { value: "START_REVIEW", label: t("startDuplicateReview") },
                { value: "DUPLICATE", label: t("candidateStatuses.DUPLICATE") },
                { value: "NOT_DUPLICATE", label: t("candidateStatuses.NOT_DUPLICATE") },
                { value: "AUTHORIZED_CO_LISTING", label: t("candidateStatuses.AUTHORIZED_CO_LISTING") },
              ]
            : [
                { value: "", label: t("chooseAction") },
                { value: "UPHELD", label: t("appealStatuses.UPHELD") },
                { value: "OVERTURNED", label: t("appealStatuses.OVERTURNED") },
              ]
        }
        placeholder={t("chooseAction")}
        emptyMessage={comboT("noOptions")}
        disabled={pending}
        onValueChange={() => {
          form.setValue("listingId", "");
          form.clearErrors();
        }}
      />
      {needsListing && (
        <div className="space-y-1">
          <FormCombobox
            control={form.control}
            name="listingId"
            label={t(action === "START_REVIEW" ? "listingToReview" : "listingToReject")}
            options={[
              { value: "", label: t("chooseListing") },
              ...eligible.map((listing) => ({
                value: listing.id,
                label: `${listing.title} (${listing.id})`,
              })),
            ]}
            placeholder={t("chooseListing")}
            emptyMessage={comboT("noOptions")}
            disabled={pending || eligible.length === 0}
            onValueChange={() => form.clearErrors("listingId")}
          />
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
        </div>
      )}
      {decision.kind === "appeal" && action === "OVERTURNED" && (
        <div className="space-y-1">
          <FormCombobox
            control={form.control}
            name="outcome"
            label={t("appealOutcome")}
            options={[
              { value: "", label: t("chooseOutcome") },
              { value: "NOT_DUPLICATE", label: t("candidateStatuses.NOT_DUPLICATE") },
              { value: "AUTHORIZED_CO_LISTING", label: t("candidateStatuses.AUTHORIZED_CO_LISTING") },
            ]}
            placeholder={t("chooseOutcome")}
            emptyMessage={comboT("noOptions")}
            disabled={pending}
            onValueChange={() => form.clearErrors("outcome")}
          />
          <p className="text-sm text-muted-foreground">{t("overturnWarning")}</p>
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
