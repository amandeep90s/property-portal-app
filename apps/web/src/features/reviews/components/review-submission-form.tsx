"use client";

import { useMutation } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import { type CreateReviewInput, createReviewSchema } from "@repo/contracts";
import { FormField } from "@/components/form/form-field";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Rating } from "@/components/ui/rating";
import { useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";

import { reviewsApi } from "../lib/reviews-api";

type ReviewFormValues = {
  rating: number;
  review: string;
};

type ReviewSubmissionFormProps =
  | {
      contextType: "USER";
      targetUsername: string;
      translationNamespace: "ProfileReview";
    }
  | {
      contextType: "LISTING";
      contextId: string;
      translationNamespace: "ListingReview";
    }
  | {
      contextType: "SERVICE";
      contextId: string;
      translationNamespace: "ServiceReview";
    };

export function ReviewSubmissionForm(props: ReviewSubmissionFormProps) {
  const t = useTranslations(props.translationNamespace);
  const sessionQuery = useAuthSessionQuery();
  const form = useForm<ReviewFormValues>({ defaultValues: { rating: 0, review: "" } });
  const mutation = useMutation({
    mutationFn: (input: CreateReviewInput) => reviewsApi.create(input),
  });
  const signedOut = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
  const isOwnProfile =
    props.contextType === "USER" &&
    sessionQuery.data?.user.profile?.username.toLowerCase() === props.targetUsername.toLowerCase();

  function submit(values: ReviewFormValues) {
    mutation.reset();
    form.clearErrors();
    if (values.rating === 0) {
      form.setError("rating", { type: "required", message: t("validation.rating") }, { shouldFocus: true });
      return;
    }

    const review = values.review.trim();
    const reviewFields = {
      rating: values.rating,
      ...(review ? { review } : {}),
    };
    const input: CreateReviewInput =
      props.contextType === "USER"
        ? {
            contextType: "USER",
            targetUsername: props.targetUsername,
            ...reviewFields,
          }
        : props.contextType === "LISTING"
          ? {
              contextType: "LISTING",
              contextId: props.contextId,
              ...reviewFields,
            }
          : {
              contextType: "SERVICE",
              contextId: props.contextId,
              ...reviewFields,
            };
    const parsed = createReviewSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "rating") {
          form.setError("rating", { message: t("validation.rating") });
        } else if (issue.path[0] === "review") {
          form.setError("review", { message: t("validation.review") });
        }
      }
      return;
    }
    mutation.mutate(parsed.data);
  }

  function requestErrorMessage(error: Error) {
    if (error instanceof ApiClientError) {
      if (error.status === 401) return t("sessionExpired");
      if (error.status === 403) return t("enquiryRequired");
      if (error.status === 404) return t("targetUnavailable");
      if (error.status === 409) return t("alreadySubmitted");
      if (error.status === 429) return t("rateLimited");
    }
    return t("requestFailed");
  }

  return (
    <section aria-labelledby="review-form-title" className="border-t border-border pt-6">
      <Card className="rounded-xl border-border shadow-none">
        <CardHeader>
          <h2 id="review-form-title" className="text-lg font-semibold">
            {t("title")}
          </h2>
          <CardDescription>{t("description")}</CardDescription>
        </CardHeader>
        <CardContent>
          {sessionQuery.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("checkingSession")}
            </p>
          )}
          {sessionQuery.isError &&
            !(sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401) && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>{t("sessionFailedTitle")}</AlertTitle>
                <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                  <span>{t("requestFailed")}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => void sessionQuery.refetch()}>
                    {t("retry")}
                  </Button>
                </AlertDescription>
              </Alert>
            )}
          {!sessionQuery.isPending && (!sessionQuery.isError || signedOut) && !sessionQuery.data && (
            <div className="space-y-3">
              <p className="text-sm leading-6 text-muted-foreground">{t("signInDescription")}</p>
              <Link href="/login" className={buttonVariants({ variant: "outline" })}>
                {t("signIn")}
              </Link>
            </div>
          )}
          {sessionQuery.data &&
            (isOwnProfile ? (
              <p role="status" className="text-sm leading-6 text-muted-foreground">
                {t("selfReview")}
              </p>
            ) : mutation.isSuccess ? (
              <Alert>
                <CheckCircle2 aria-hidden="true" />
                <AlertTitle>{t("successTitle")}</AlertTitle>
                <AlertDescription>{t("successDescription")}</AlertDescription>
              </Alert>
            ) : (
              <form method="post" noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
                {mutation.isError && (
                  <Alert variant="destructive">
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>{t("requestFailedTitle")}</AlertTitle>
                    <AlertDescription>{requestErrorMessage(mutation.error)}</AlertDescription>
                  </Alert>
                )}
                <FieldGroup>
                  <FormField
                    control={form.control}
                    name="rating"
                    label={t("rating")}
                    requiredIndicator
                    disabled={mutation.isPending}
                    group
                    description={t("chooseRating")}
                  >
                    {({ field, fieldState, id, describedBy }) => (
                      <Rating
                        rating={field.value}
                        onRatingChange={(rating) => {
                          form.clearErrors("rating");
                          field.onChange(rating);
                        }}
                        onBlur={field.onBlur}
                        editable
                        disabled={mutation.isPending}
                        getStarLabel={(rating) => t("ratingOption", { rating })}
                        aria-labelledby={`${id}-label`}
                        aria-describedby={describedBy}
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  </FormField>
                  <FormTextarea
                    control={form.control}
                    name="review"
                    label={`${t("review")} (${t("optional")})`}
                    description={t("reviewHint")}
                    maxLength={2000}
                    rows={4}
                    disabled={mutation.isPending}
                  />
                </FieldGroup>
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? t("submitting") : t("submit")}
                </Button>
              </form>
            ))}
        </CardContent>
      </Card>
    </section>
  );
}
