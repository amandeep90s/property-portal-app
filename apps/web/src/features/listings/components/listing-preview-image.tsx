"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { cn } from "@/lib/utils";

import { orderedListingImages, useListingImages } from "../lib/use-listing-images";
import { ListingPhoto } from "./listing-photo";

export function ListingPreviewImage({ slug, title, className }: { slug: string; title: string; className?: string }) {
  const t = useTranslations("ListingDetail");
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const gallery = useListingImages(slug, visible);
  const image = orderedListingImages(gallery.data?.items ?? [])[0];

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      rootMargin: "200px",
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={cn("relative isolate overflow-hidden bg-secondary", className)}>
      {image && !gallery.isError ? (
        <ListingPhoto
          key={`${image.id}-${gallery.dataUpdatedAt}`}
          image={image}
          alt={title}
          className="absolute inset-0"
        />
      ) : (
        <MarketplacePlaceholderImage kind="property" className="absolute inset-0" />
      )}
      {visible && gallery.isPending && (
        <span role="status" className="sr-only">
          {t("loadingPhotos")}
        </span>
      )}
      {gallery.isError && (
        <p
          role="status"
          className="absolute inset-x-2 top-2 rounded-md border border-border bg-card/95 p-2 text-xs text-card-foreground"
        >
          {gallery.error instanceof ApiClientError && gallery.error.status === 404
            ? t("photosUnavailable")
            : t("photosFailed")}
        </p>
      )}
    </div>
  );
}
