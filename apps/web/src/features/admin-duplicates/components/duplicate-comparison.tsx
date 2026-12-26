"use client";

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { DuplicateComparisonListing, ListingImageListResponse } from "@repo/contracts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatInrAmount } from "@/lib/format-inr";

import { adminDuplicatesApi } from "../lib/admin-duplicates-api";
import { type DecisionContext, DuplicateDecision } from "./duplicate-decision";

export function DuplicateComparison({ candidateId, decision }: { candidateId: string; decision?: DecisionContext }) {
  const t = useTranslations("AdminDuplicates");
  const query = useQuery({
    queryKey: ["admin-duplicates", "comparison", candidateId],
    queryFn: () => adminDuplicatesApi.comparison(candidateId),
    gcTime: 0,
    retry: false,
  });

  if (query.isPending) {
    return <Skeleton role="status" aria-label={t("comparisonLoading")} className="h-48 w-full" />;
  }
  if (query.isError) {
    const unavailable = query.error instanceof ApiClientError && [401, 403, 404].includes(query.error.status);
    return (
      <Alert variant="destructive" role="alert">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>{t(unavailable ? "comparisonUnavailable" : "comparisonFailed")}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
            {t("retry")}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <ComparisonContent
      candidateId={candidateId}
      listing={query.data.listing}
      other={query.data.candidateListing}
      decision={decision}
    />
  );
}

function ComparisonContent({
  candidateId,
  listing,
  other,
  decision,
}: {
  candidateId: string;
  listing: DuplicateComparisonListing;
  other: DuplicateComparisonListing;
  decision?: DecisionContext;
}) {
  const t = useTranslations("AdminDuplicates");
  const photos = useQuery({
    queryKey: ["admin-duplicates", "images", candidateId],
    queryFn: () => adminDuplicatesApi.images(candidateId),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: 40_000,
    refetchOnWindowFocus: "always",
    retry: false,
  });
  return (
    <div className="space-y-5">
      <p className="border-l-2 border-border pl-4 text-sm leading-6 text-muted-foreground">{t("comparisonNotice")}</p>
      {!photos.isPending && !photos.isError && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={photos.isFetching}
          onClick={() => void photos.refetch()}
        >
          {t("refreshPhotos")}
        </Button>
      )}
      {photos.isError && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{t("photosFailed")}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => void photos.refetch()}>
              {t("retry")}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ListingDetails
          listing={listing}
          label={t("firstListing")}
          photos={photos.isError ? undefined : photos.data?.listing}
          pending={photos.isPending}
        />
        <ListingDetails
          listing={other}
          label={t("secondListing")}
          photos={photos.isError ? undefined : photos.data?.candidateListing}
          pending={photos.isPending}
        />
      </div>
      {decision && <DuplicateDecision candidateId={candidateId} listings={[listing, other]} decision={decision} />}
    </div>
  );
}

function ListingDetails({
  listing,
  label,
  photos,
  pending,
}: {
  listing: DuplicateComparisonListing;
  label: string;
  photos: ListingImageListResponse | undefined;
  pending: boolean;
}) {
  const t = useTranslations("AdminDuplicates");
  const details = useTranslations("AdminListings");
  const statuses = useTranslations("SellerListings");
  const locale = useLocale();
  return (
    <section className="min-w-0 space-y-4 rounded-xl border border-border/70 bg-card p-4 sm:p-5">
      <header className="space-y-3 border-b border-border/70 pb-4">
        <p className="text-xs text-muted-foreground wrap-anywhere">
          {label}: {listing.id}
        </p>
        <h3 className="font-heading text-xl font-medium tracking-tight wrap-anywhere">{listing.title}</h3>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{statuses(`status.${listing.status}`)}</Badge>
          {listing.isDeleted && <Badge variant="outline">{t("deletedListing")}</Badge>}
        </div>
      </header>
      <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
        <Detail label={details("propertyType")} value={listing.propertyType} />
        <Detail label={details("purpose")} value={details(`purposes.${listing.purpose}`)} />
        <Detail label={details("address")} value={listing.address ?? details("notProvided")} />
        <Detail
          label={t("location")}
          value={[listing.locality, listing.cityName, listing.stateCode, listing.countryCode]
            .filter(Boolean)
            .join(", ")}
        />
        <Detail
          label={details("price")}
          value={
            listing.price === null
              ? details("priceOnRequest")
              : `${formatInrAmount(listing.price, locale)} · ${details(`priceTypes.${listing.priceType}`)}`
          }
        />
        <Detail label={details("negotiable")} value={details(listing.negotiable ? "yes" : "no")} />
        <Detail
          label={details("area")}
          value={
            listing.areaValue === null
              ? details("notProvided")
              : `${listing.areaValue} ${listing.areaUnit ? details(`areaUnits.${listing.areaUnit}`) : ""} · ${details(`areaBases.${listing.areaBasis}`)}`
          }
        />
        <Detail
          label={details("bedrooms")}
          value={listing.bedrooms === null ? details("notProvided") : String(listing.bedrooms)}
        />
        <Detail
          label={details("bathrooms")}
          value={listing.bathrooms === null ? details("notProvided") : String(listing.bathrooms)}
        />
        <Detail
          label={details("furnishing")}
          value={listing.furnishing ? details(`furnishings.${listing.furnishing}`) : details("notProvided")}
        />
        <Detail label={details("photoCount")} value={String(listing.photoCount)} />
        <div className="sm:col-span-2">
          <Detail label={details("descriptionLabel")} value={listing.description || details("notProvided")} />
        </div>
      </dl>
      <div className="space-y-2">
        <h4 className="text-sm font-medium">{details("photosTitle")}</h4>
        {pending ? (
          <Skeleton role="status" aria-label={details("loadingPhotos")} className="h-32 w-full" />
        ) : photos && photos.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{details("noPhotos")}</p>
        ) : photos ? (
          <ul className="grid grid-cols-2 gap-2">
            {photos.items.map((image, index) => (
              <li key={`${image.id}-${image.url}`}>
                <Photo
                  image={image}
                  alt={details("photoLabel", {
                    title: listing.title,
                    index: index + 1,
                    count: photos.items.length,
                  })}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm whitespace-pre-wrap wrap-anywhere">{value}</dd>
    </div>
  );
}

function Photo({ image, alt }: { image: ListingImageListResponse["items"][number]; alt: string }) {
  const t = useTranslations("AdminListings");
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative flex aspect-4/3 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
      {failed ? (
        <p role="status" className="p-3 text-sm text-muted-foreground">
          {t("photoFailed")}
        </p>
      ) : (
        <Image
          src={image.url}
          alt={alt}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          className="object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
