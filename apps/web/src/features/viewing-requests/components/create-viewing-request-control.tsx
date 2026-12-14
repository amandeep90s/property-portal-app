"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiClientError } from "@repo/api-client";
import { viewingRequestTimeWindowsSchema, type ViewingRequestCreateInput } from "@repo/contracts";
import { AlertCircle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/features/auth/lib/auth-api";
import { viewingRequestsApi } from "../lib/viewing-requests-api";

type ViewingWindowForm = {
  requestedTimeWindows: { startAt: string; endAt: string }[];
};

const VIEWING_REQUEST_MAX_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

function getViewingRequestSubmissionTime() {
  const now = Date.now();
  return {
    now,
    latestAllowed: now + VIEWING_REQUEST_MAX_WINDOW_MS,
  };
}

export function CreateViewingRequestControl({ listingId }: { listingId: string }) {
  const t = useTranslations("ViewingRequests");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<{ id: string; number: number } | null>(null);
  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const form = useForm<ViewingWindowForm>({
    defaultValues: { requestedTimeWindows: [{ startAt: "", endAt: "" }] },
  });
  const fieldArray = useFieldArray({ control: form.control, name: "requestedTimeWindows" });
  const mutation = useMutation({
    mutationFn: (input: ViewingRequestCreateInput) => viewingRequestsApi.create(listingId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-viewing-requests"] });
    },
  });

  function submit(values: ViewingWindowForm) {
    if (mutation.isPending) return;
    form.clearErrors();
    mutation.reset();
    const { now, latestAllowed } = getViewingRequestSubmissionTime();
    let hasError = false;
    const requestedTimeWindows = values.requestedTimeWindows.map((window, index) => {
      const start = Date.parse(window.startAt);
      const end = Date.parse(window.endAt);
      if (!Number.isFinite(start)) {
        form.setError(`requestedTimeWindows.${index}.startAt`, {
          message: t("validation.required"),
        });
        hasError = true;
      } else if (start <= now) {
        form.setError(`requestedTimeWindows.${index}.startAt`, { message: t("validation.future") });
        hasError = true;
      } else if (start > latestAllowed) {
        form.setError(`requestedTimeWindows.${index}.startAt`, {
          message: t("validation.within30Days"),
        });
        hasError = true;
      }
      if (!Number.isFinite(end)) {
        form.setError(`requestedTimeWindows.${index}.endAt`, { message: t("validation.required") });
        hasError = true;
      } else if (Number.isFinite(start) && end <= start) {
        form.setError(`requestedTimeWindows.${index}.endAt`, {
          message: t("validation.endAfterStart"),
        });
        hasError = true;
      } else if (end > latestAllowed) {
        form.setError(`requestedTimeWindows.${index}.endAt`, {
          message: t("validation.within30Days"),
        });
        hasError = true;
      }
      return {
        startAt: Number.isFinite(start) ? new Date(start).toISOString() : "",
        endAt: Number.isFinite(end) ? new Date(end).toISOString() : "",
      };
    });
    if (hasError) return;
    const parsed = viewingRequestTimeWindowsSchema.safeParse(requestedTimeWindows);
    if (!parsed.success) {
      form.setError("root", { message: t("validation.invalidWindow") });
      return;
    }
    mutation.mutate({ requestedTimeWindows: parsed.data });
  }

  function handleOpenChange(nextOpen: boolean, eventDetails: { reason?: string }) {
    if (!nextOpen && (mutation.isPending || eventDetails.reason !== "close-press")) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setRemoveTarget(null);
      mutation.reset();
      form.reset();
    }
  }

  if (sessionQuery.isPending) {
    return (
      <Button type="button" variant="outline" className="h-auto min-h-10 w-full py-2 whitespace-normal" disabled>
        {t("checkingSignIn")}
      </Button>
    );
  }
  if (sessionQuery.isError && !(sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401)) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>{t("sessionFailed")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void sessionQuery.refetch()}>
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  if (!sessionQuery.data) {
    return (
      <Link
        href="/login"
        className={buttonVariants({
          variant: "outline",
          className: "h-auto min-h-10 w-full py-2 whitespace-normal",
        })}
      >
        {t("signInToRequest")}
      </Link>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" className="h-auto min-h-10 w-full py-2 whitespace-normal" />}>
        {t("requestViewing")}
      </DialogTrigger>
      <DialogContent
        className="max-h-[calc(100%-2rem)] max-w-lg overflow-y-auto sm:max-w-lg"
        showCloseButton={!mutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>{t("createTitle")}</DialogTitle>
          <DialogDescription>{t("createDescription")}</DialogDescription>
        </DialogHeader>

        {mutation.isSuccess ? (
          <Alert>
            <CheckCircle2 aria-hidden="true" />
            <AlertTitle>{t("createdTitle")}</AlertTitle>
            <AlertDescription className="space-y-3">
              <p>{t("createdDescription")}</p>
              <Link href="/viewing-requests" className={buttonVariants({ variant: "outline" })}>
                {t("myRequests")}
              </Link>
            </AlertDescription>
          </Alert>
        ) : (
          <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
            {mutation.isError && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                <AlertDescription>{t("requestFailed")}</AlertDescription>
              </Alert>
            )}
            {form.formState.errors.root?.message && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
              </Alert>
            )}
            <FieldGroup>
              {fieldArray.fields.map((field, index) => (
                <fieldset key={field.id} className="grid gap-3 rounded-lg border border-border p-4">
                  <legend className="px-1 text-sm font-medium">{t("optionNumber", { number: index + 1 })}</legend>
                  <Controller
                    control={form.control}
                    name={`requestedTimeWindows.${index}.startAt`}
                    render={({ field: inputField, fieldState }) => (
                      <div className="grid gap-2">
                        <Label htmlFor={inputField.name}>{t("startAt")}</Label>
                        <Input
                          {...inputField}
                          id={inputField.name}
                          type="datetime-local"
                          required
                          disabled={mutation.isPending}
                          aria-invalid={fieldState.invalid}
                          aria-describedby={fieldState.error ? `${inputField.name}-error` : undefined}
                        />
                        {fieldState.error && (
                          <p id={`${inputField.name}-error`} role="alert" className="text-sm text-destructive">
                            {fieldState.error.message}
                          </p>
                        )}
                      </div>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`requestedTimeWindows.${index}.endAt`}
                    render={({ field: inputField, fieldState }) => (
                      <div className="grid gap-2">
                        <Label htmlFor={inputField.name}>{t("endAt")}</Label>
                        <Input
                          {...inputField}
                          id={inputField.name}
                          type="datetime-local"
                          required
                          disabled={mutation.isPending}
                          aria-invalid={fieldState.invalid}
                          aria-describedby={fieldState.error ? `${inputField.name}-error` : undefined}
                        />
                        {fieldState.error && (
                          <p id={`${inputField.name}-error`} role="alert" className="text-sm text-destructive">
                            {fieldState.error.message}
                          </p>
                        )}
                      </div>
                    )}
                  />
                  {fieldArray.fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-fit"
                      disabled={mutation.isPending}
                      onClick={() => setRemoveTarget({ id: field.id, number: index + 1 })}
                    >
                      <Trash2 aria-hidden="true" />
                      {t("removeOption")}
                    </Button>
                  )}
                </fieldset>
              ))}
            </FieldGroup>
            {fieldArray.fields.length < 3 && (
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => fieldArray.append({ startAt: "", endAt: "" })}
              >
                <Plus aria-hidden="true" />
                {t("addOption")}
              </Button>
            )}
            <p className="text-sm leading-6 text-muted-foreground">{t("requestNotice")}</p>
            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? t("submitting") : t("submit")}
              </Button>
            </DialogFooter>
          </form>
        )}
        <DeleteConfirmationDialog
          open={removeTarget !== null}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setRemoveTarget(null);
          }}
          onConfirm={() => {
            const index = fieldArray.fields.findIndex((field) => field.id === removeTarget?.id);
            if (index !== -1) fieldArray.remove(index);
            setRemoveTarget(null);
          }}
          description={t("confirmRemoveOption", { number: removeTarget?.number ?? 0 })}
          pending={false}
        />
      </DialogContent>
    </Dialog>
  );
}
