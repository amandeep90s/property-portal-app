"use client";

import { ApiClientError } from "@repo/api-client";
import { createReviewSchema, type CreateReviewInput } from "@repo/contracts";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/form/form-field";
import { FormTextarea } from "@/components/form/form-textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Rating } from "@/components/ui/rating";
import { authApi } from "@/features/auth/lib/auth-api";
import { reviewsApi } from "../lib/reviews-api";

type ReviewFormValues = {
  rating: number;
  review: string;
};

export function ListingReviewForm({ listingId }: { listingId: string }) {
  const t = useTranslations("ListingReview");
  const sessionQuery = useQuery({ queryKey: ["auth-session"], queryFn: authApi.getSession, retry: false });
  const form = useForm<ReviewFormValues>({ defaultValues: { rating: 0, review: "" } });
  const mutation = useMutation({
    mutationFn: (input: CreateReviewInput) => reviewsApi.create(input),
  });
  const signedOut = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;

  function submit(values: ReviewFormValues) {
    mutation.reset();
    form.clearErrors();
    if (values.rating === 0) {
      form.setError("rating", { type: "required", message: t("validation.rating") }, { shouldFocus: true });
      return;
    }
    const text = values.review.trim();
    if (!text) {
      form.setError("review", { type: "required", message: t("validation.reviewRequired") }, { shouldFocus: true });
      return;
    }
    const parsed = createReviewSchema.safeParse({
      contextType: "LISTING",
      contextId: listingId,
      rating: values.rating,
      review: text,
    });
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
      if (error.status === 404) return t("listingUnavailable");
      if (error.status === 409) return t("alreadySubmitted");
      if (error.status === 429) return t("rateLimited");
    }
    return t("requestFailed");
  }

  return (
    <section aria-labelledby="listing-review-title" className="border-t border-border pt-6">
      <Card className="rounded-xl border-border shadow-none">
        <CardHeader>
          <h2 id="listing-review-title" className="text-lg font-semibold">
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
            (mutation.isSuccess ? (
              <Alert>
                <CheckCircle2 aria-hidden="true" />
                <AlertTitle>{t("successTitle")}</AlertTitle>
                <AlertDescription>{t("successDescription")}</AlertDescription>
              </Alert>
            ) : (
              <form noValidate onSubmit={form.handleSubmit(submit)} className="space-y-5">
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
                    label={t("review")}
                    requiredIndicator
                    description={t("reviewHint")}
                    maxLength={2000}
                    rows={4}
                    required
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
