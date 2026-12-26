"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, ImageOffIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";

import { ApiClientError } from "@repo/api-client";
import type { AdminListingReviewResponse, ListingImageListResponse } from "@repo/contracts";
import { adminListingRejectSchema } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatInrAmount } from "@/lib/format-inr";

import { adminListingsApi } from "../lib/admin-listings-api";
import {
  canAttemptListingApproval,
  isGalleryAvailable,
  recordGalleryImageResult,
} from "../lib/listing-approval-readiness";

type ReviewData = AdminListingReviewResponse;
type ReviewPhoto = ListingImageListResponse["items"][number];
type RejectForm = { reason: string };
type CompletedDecision = "approved" | "rejected";

export function AdminListingReview({ id }: { id: string }) {
  const t = useTranslations("AdminListings");
  const [completion, setCompletion] = useState<{ id: string; decision: CompletedDecision } | null>(null);
  const completedDecision = completion?.id === id ? completion.decision : null;
  const query = useQuery({
    queryKey: ["admin-listings", "review", id],
    queryFn: () => adminListingsApi.getReview(id),
    enabled: completedDecision === null,
    gcTime: 0,
    retry: false,
  });

  return (
    <div className="space-y-6">
      <Link
        href="/admin/listings"
        className="inline-flex min-h-9 items-center gap-2 text-sm font-medium text-foreground underline underline-offset-4"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        {t("backToQueue")}
      </Link>
      {completedDecision ? (
        <Alert role="status">
          <AlertDescription>
            {t(completedDecision === "approved" ? "approvalSuccess" : "rejectionSuccess")}
          </AlertDescription>
        </Alert>
      ) : query.isPending ? (
        <div role="status" aria-label={t("loadingReview")} className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : query.isError ? (
        <LoadError message={t(reviewErrorTranslationKey(query.error))} onRetry={() => void query.refetch()} />
      ) : (
        <ReviewContent
          key={`${query.data.id}-${query.data.status}`}
          listing={query.data}
          onDecision={(decision) => setCompletion({ id, decision })}
        />
      )}
    </div>
  );
}

function ReviewContent({
  listing,
  onDecision,
}: {
  listing: ReviewData;
  onDecision: (decision: CompletedDecision) => void;
}) {
  const t = useTranslations("AdminListings");
  const locale = useLocale();
  const images = useQuery({
    queryKey: ["admin-listings", "images", listing.id],
    queryFn: () => adminListingsApi.getImages(listing.id),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 40_000,
    refetchOnWindowFocus: "always",
    retry: false,
  });
  const [photoLoad, setPhotoLoad] = useState<{ version: number; results: Record<string, "loaded" | "failed"> }>({
    version: 0,
    results: {},
  });
  const galleryAvailable = isGalleryAvailable(
    photoLoad,
    images.dataUpdatedAt,
    images.data?.items.map((image) => image.id) ?? [],
    images.isError,
  );

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 space-y-6">
        <Card className="min-w-0 border-border/70 bg-card shadow-none">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-2">
                <Badge variant={listing.status === "PENDING_REVIEW" ? "secondary" : "outline"}>
                  {t(`statuses.${listing.status}`)}
                </Badge>
                <CardTitle className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
                  {listing.title}
                </CardTitle>
                <CardDescription>
                  {[listing.locality, listing.cityName, listing.stateCode, listing.countryCode]
                    .filter(Boolean)
                    .join(", ")}
                </CardDescription>
              </div>
              <p className="text-sm text-muted-foreground">
                {listing.submittedAt
                  ? t("submittedAt", { date: new Date(listing.submittedAt).toLocaleString(locale) })
                  : t("submissionDateUnavailable")}
              </p>
            </div>
          </CardHeader>
          <CardContent className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Detail label={t("propertyType")} value={listing.propertyType} />
            <Detail label={t("purpose")} value={t(`purposes.${listing.purpose}`)} />
            <Detail
              label={t("price")}
              value={
                listing.price === null
                  ? t("priceOnRequest")
                  : `${formatInrAmount(listing.price, locale)} · ${t(`priceTypes.${listing.priceType}`)}`
              }
            />
            <Detail label={t("negotiable")} value={listing.negotiable ? t("yes") : t("no")} />
            <Detail
              label={t("area")}
              value={
                listing.areaValue === null
                  ? t("notProvided")
                  : `${listing.areaValue} ${listing.areaUnit ? t(`areaUnits.${listing.areaUnit}`) : ""} · ${t(`areaBases.${listing.areaBasis}`)}`
              }
            />
            <Detail
              label={t("bedrooms")}
              value={listing.bedrooms === null ? t("notProvided") : String(listing.bedrooms)}
            />
            <Detail
              label={t("bathrooms")}
              value={listing.bathrooms === null ? t("notProvided") : String(listing.bathrooms)}
            />
            <Detail
              label={t("furnishing")}
              value={listing.furnishing ? t(`furnishings.${listing.furnishing}`) : t("notProvided")}
            />
            <Detail label={t("address")} value={listing.address ?? t("notProvided")} />
            <Detail label={t("photoCount")} value={String(listing.photoCount)} />
            <div className="space-y-1 sm:col-span-2">
              <p className="text-xs font-medium text-muted-foreground">{t("descriptionLabel")}</p>
              <p className="wrap-break-word whitespace-pre-wrap text-sm leading-6">{listing.description}</p>
            </div>
          </CardContent>
        </Card>

        <ListingReviewGallery
          title={listing.title}
          query={images}
          onPhotoLoad={(imageId, failed) => {
            const version = images.dataUpdatedAt;
            setPhotoLoad((previous) => recordGalleryImageResult(previous, version, imageId, failed));
          }}
        />
      </div>
      <ReviewDecisionPanel listing={listing} galleryAvailable={galleryAvailable} onDecision={onDecision} />
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="wrap-break-word text-sm">{value}</p>
    </div>
  );
}

function ListingReviewGallery({
  title,
  query,
  onPhotoLoad,
}: {
  title: string;
  query: UseQueryResult<ListingImageListResponse>;
  onPhotoLoad: (imageId: string, failed: boolean) => void;
}) {
  const t = useTranslations("AdminListings");
  const orderedImages = [...(query.data?.items ?? [])].sort(
    (left, right) => Number(right.isCover) - Number(left.isCover) || left.sortOrder - right.sortOrder,
  );

  return (
    <Card className="border-border/70 bg-card shadow-none">
      <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle>{t("photosTitle")}</CardTitle>
          <CardDescription>{t("galleryPrivacyNote")}</CardDescription>
        </div>
        {!query.isPending && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {t("refreshPhotos")}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <div role="status" aria-label={t("loadingPhotos")}>
            <Skeleton className="aspect-4/3 w-full" />
          </div>
        ) : query.isError ? (
          <LoadError message={t("photosFailed")} onRetry={() => void query.refetch()} />
        ) : orderedImages.length === 0 ? (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-5 text-center">
            <ImageOffIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
          </div>
        ) : (
          <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
            {orderedImages.map((image, index) => (
              <li key={`${image.id}-${query.dataUpdatedAt}`} className="min-w-0">
                <ReviewPhoto
                  image={image}
                  alt={t("photoLabel", { title, index: index + 1, count: orderedImages.length })}
                  onLoad={() => onPhotoLoad(image.id, false)}
                  onError={() => onPhotoLoad(image.id, true)}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ReviewPhoto({
  image,
  alt,
  onLoad,
  onError,
}: {
  image: ReviewPhoto;
  alt: string;
  onLoad: () => void;
  onError: () => void;
}) {
  const t = useTranslations("AdminListings");
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
      {failed ? (
        <p role="status" className="px-4 text-center text-sm text-muted-foreground">
          {t("photoFailed")}
        </p>
      ) : (
        <Image
          src={image.url}
          alt={alt}
          fill
          unoptimized
          loading="eager"
          referrerPolicy="no-referrer"
          className="object-contain"
          onLoad={onLoad}
          onError={() => {
            setFailed(true);
            onError();
          }}
        />
      )}
    </div>
  );
}

function ReviewDecisionPanel({
  listing,
  galleryAvailable,
  onDecision,
}: {
  listing: ReviewData;
  galleryAvailable: boolean;
  onDecision: (decision: CompletedDecision) => void;
}) {
  const t = useTranslations("AdminListings");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [confirmApproval, setConfirmApproval] = useState(false);
  const rejectForm = useForm<RejectForm>({ defaultValues: { reason: "" } });
  const startMutation = useMutation({
    mutationFn: () => adminListingsApi.startReview(listing.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-listings", "review", listing.id] }),
        queryClient.invalidateQueries({ queryKey: ["admin-listings", "queue"] }),
      ]);
    },
  });
  const approveMutation = useMutation({
    mutationFn: () => adminListingsApi.approve(listing.id),
    onSuccess: () => {
      onDecision("approved");
      void queryClient.invalidateQueries({ queryKey: ["admin-listings", "queue"] });
    },
  });
  const rejectMutation = useMutation({
    mutationFn: (input: { reason: string }) => adminListingsApi.reject(listing.id, input),
    onSuccess: () => {
      onDecision("rejected");
      void queryClient.invalidateQueries({ queryKey: ["admin-listings", "queue"] });
    },
  });

  const underReview = listing.status === "UNDER_REVIEW";
  const approvalReady = canAttemptListingApproval(listing, galleryAvailable);
  const decisionError = startMutation.error ?? approveMutation.error ?? rejectMutation.error;
  const pending = startMutation.isPending || approveMutation.isPending || rejectMutation.isPending;

  const clearDecisionErrors = () => {
    startMutation.reset();
    approveMutation.reset();
    rejectMutation.reset();
  };

  const submitRejection: SubmitHandler<RejectForm> = (values) => {
    clearDecisionErrors();
    const parsed = adminListingRejectSchema.safeParse(values);
    if (!parsed.success) {
      rejectForm.setError("reason", { message: t("reasonRequired") });
      return;
    }
    rejectForm.clearErrors();
    rejectMutation.mutate(parsed.data);
  };

  return (
    <Card className="h-fit border-border/70 bg-card shadow-none xl:sticky xl:top-20">
      <CardHeader>
        <CardTitle>{t("decisionTitle")}</CardTitle>
        <CardDescription>{t("decisionDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-3 border-y border-border/70 py-4 text-sm">
          <CheckRow
            label={t("identityCheck")}
            value={listing.identityVerified ? t("verified") : t("notVerified")}
            passed={listing.identityVerified}
          />
          <CheckRow
            label={t("authorityDeclarationCheck")}
            value={
              listing.authorityAttestedAt
                ? t("authorityDeclaredAt", { date: new Date(listing.authorityAttestedAt).toLocaleString(locale) })
                : t("notDeclared")
            }
            passed={listing.authorityAttestedAt !== null}
          />
          <CheckRow label={t("photoCount")} value={String(listing.photoCount)} passed={listing.photoCount > 0} />
        </ul>
        {listing.authorityStatus && (
          <p className="text-xs leading-5 text-muted-foreground">
            {t("legacyAuthorityEvidenceStatus", { status: t(`authorityStatuses.${listing.authorityStatus}`) })}
          </p>
        )}
        <Alert>
          <AlertDescription>{t("approvalNote")}</AlertDescription>
        </Alert>
        {decisionError && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>
              {decisionError instanceof ApiClientError && (decisionError.status === 401 || decisionError.status === 403)
                ? t("permissionRequired")
                : t("decisionFailed")}
            </AlertDescription>
          </Alert>
        )}
        {!underReview ? (
          <Button
            type="button"
            className="w-full"
            disabled={pending}
            onClick={() => {
              clearDecisionErrors();
              startMutation.mutate();
            }}
          >
            {startMutation.isPending ? t("startingReview") : t("startReview")}
          </Button>
        ) : (
          <div className="space-y-3">
            <Button
              type="button"
              className="w-full"
              disabled={pending || !approvalReady}
              onClick={() => setConfirmApproval(true)}
            >
              {approveMutation.isPending ? t("approving") : t("approve")}
            </Button>
            {!approvalReady && <p className="text-sm text-muted-foreground">{t("approvalUnavailable")}</p>}
            <AlertDialog open={confirmApproval} onOpenChange={setConfirmApproval}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("confirmApprovalTitle")}</AlertDialogTitle>
                  <AlertDialogDescription>{t("confirmApprovalDescription")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("cancelReject")}</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={pending || !approvalReady}
                    onClick={() => {
                      if (!approvalReady || pending) return;
                      clearDecisionErrors();
                      approveMutation.mutate();
                    }}
                  >
                    {t("approve")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {showRejectForm ? (
              <form
                method="post"
                noValidate
                onSubmit={rejectForm.handleSubmit(submitRejection)}
                className="space-y-3 border-t border-border pt-3"
              >
                <label htmlFor="admin-listing-rejection-reason" className="grid gap-1 text-sm font-medium">
                  <span>{t("rejectionReason")}</span>
                  <Textarea
                    id="admin-listing-rejection-reason"
                    rows={4}
                    maxLength={500}
                    disabled={pending}
                    aria-invalid={Boolean(rejectForm.formState.errors.reason)}
                    aria-describedby={rejectForm.formState.errors.reason ? "admin-listing-rejection-error" : undefined}
                    {...rejectForm.register("reason", {
                      onChange: () => rejectForm.clearErrors("reason"),
                    })}
                  />
                </label>
                {rejectForm.formState.errors.reason && (
                  <p id="admin-listing-rejection-error" className="text-sm text-destructive" role="alert">
                    {rejectForm.formState.errors.reason.message}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" variant="destructive" disabled={pending}>
                    {rejectMutation.isPending ? t("rejecting") : t("confirmReject")}
                  </Button>
                  <Button type="button" variant="outline" disabled={pending} onClick={() => setShowRejectForm(false)}>
                    {t("cancelReject")}
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={pending}
                onClick={() => {
                  clearDecisionErrors();
                  setShowRejectForm(true);
                }}
              >
                {t("reject")}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CheckRow({ label, value, passed }: { label: string; value: string; passed: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <Badge variant={passed ? "outline" : "secondary"}>{value}</Badge>
    </li>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const t = useTranslations("AdminListings");
  return (
    <Alert variant="destructive" role="alert">
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  );
}

function reviewErrorTranslationKey(error: unknown): "permissionRequired" | "reviewNotFound" | "reviewLoadFailed" {
  if (error instanceof ApiClientError && (error.status === 401 || error.status === 403)) {
    return "permissionRequired";
  }
  if (error instanceof ApiClientError && error.status === 404) {
    return "reviewNotFound";
  }
  return "reviewLoadFailed";
}
