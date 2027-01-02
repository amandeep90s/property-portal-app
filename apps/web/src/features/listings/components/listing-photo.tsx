"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";

import type { ListingImageListResponse } from "@repo/contracts";
import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { cn } from "@/lib/utils";

export function ListingPhoto({
  image,
  alt,
  first = false,
  sizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw",
  className,
}: {
  image: ListingImageListResponse["items"][number];
  alt: string;
  first?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");
  const t = useTranslations("ListingDetail");

  return (
    <div className={cn("relative flex items-center justify-center overflow-hidden bg-muted", className)}>
      {status === "failed" ? (
        <>
          <MarketplacePlaceholderImage kind="property" className="absolute inset-0" />
          <p
            role="status"
            className="absolute inset-x-3 top-3 rounded-md border border-border bg-card/95 p-3 text-center text-xs text-card-foreground"
          >
            {t("photoFailed")}
          </p>
        </>
      ) : (
        <Image
          src={image.url}
          alt={alt}
          fill
          sizes={sizes}
          loading={first ? "eager" : "lazy"}
          referrerPolicy="no-referrer"
          className={cn(
            "object-contain transition-opacity duration-300 motion-reduce:transition-none",
            status === "loaded" ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("failed")}
        />
      )}
    </div>
  );
}
