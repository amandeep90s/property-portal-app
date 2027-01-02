"use client";

import { ArrowLeft, ArrowRight, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useSyncExternalStore } from "react";

import { ApiClientError } from "@repo/api-client";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Carousel, CarouselContent, CarouselItem, useCarousel } from "@/components/ui/carousel";
import { Skeleton } from "@/components/ui/skeleton";

import { orderedListingImages, useListingImages } from "../lib/use-listing-images";
import { ListingPhoto } from "./listing-photo";

function GalleryNavigation({ title, count }: { title: string; count: number }) {
  const { api, scrollPrev, scrollNext, canScrollPrev, canScrollNext } = useCarousel();
  const t = useTranslations("ListingDetail");
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!api) return () => {};
      api.on("select", onChange);
      api.on("reInit", onChange);
      return () => {
        api.off("select", onChange);
        api.off("reInit", onChange);
      };
    },
    [api],
  );
  const getSelected = useCallback(() => (api ? api.selectedScrollSnap() + 1 : 0), [api]);
  const selected = useSyncExternalStore(subscribe, getSelected, () => 0);

  return (
    <div className="mt-4 flex justify-end gap-2">
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {selected > 0 && selected <= count && t("photoLabel", { title, index: selected, count })}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={scrollPrev}
        disabled={!canScrollPrev}
        aria-label={t("previousPhoto")}
      >
        <ArrowLeft aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={scrollNext}
        disabled={!canScrollNext}
        aria-label={t("nextPhoto")}
      >
        <ArrowRight aria-hidden="true" />
      </Button>
    </div>
  );
}

export function ListingGallery({ slug, title }: { slug: string; title: string }) {
  const t = useTranslations("ListingDetail");
  const gallery = useListingImages(slug);
  const images = orderedListingImages(gallery.data?.items ?? []);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{t("photos")}</h2>
          {!gallery.isPending && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={gallery.isFetching}
              onClick={() => void gallery.refetch()}
            >
              {t("refreshPhotos")}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {gallery.isPending ? (
          <div role="status" aria-label={t("loadingPhotos")}>
            <Skeleton className="aspect-4/3 w-full" />
          </div>
        ) : gallery.isError ? (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden="true" />
            <AlertDescription>
              {gallery.error instanceof ApiClientError && gallery.error.status === 404
                ? t("photosUnavailable")
                : t("photosFailed")}
            </AlertDescription>
          </Alert>
        ) : images.length === 0 ? (
          <div className="space-y-3">
            <MarketplacePlaceholderImage kind="property" className="aspect-4/3 rounded-lg" />
            <p className="text-sm text-muted-foreground">{t("noPhotos")}</p>
          </div>
        ) : (
          <Carousel aria-label={t("photos")} aria-roledescription={t("galleryRole")} tabIndex={0}>
            <CarouselContent>
              {images.map((image, index) => {
                const label = t("photoLabel", { title, index: index + 1, count: images.length });
                return (
                  <CarouselItem key={image.id} aria-label={label} aria-roledescription={t("photoRole")}>
                    <ListingPhoto
                      key={`${image.id}-${gallery.dataUpdatedAt}`}
                      image={image}
                      alt={label}
                      first={index === 0}
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      className="aspect-4/3 rounded-lg"
                    />
                  </CarouselItem>
                );
              })}
            </CarouselContent>
            {images.length > 1 && <GalleryNavigation title={title} count={images.length} />}
          </Carousel>
        )}
      </CardContent>
    </Card>
  );
}
