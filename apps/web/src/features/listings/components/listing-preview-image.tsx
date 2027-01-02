"use client";

import Image from "next/image";
import { useState } from "react";

import { MarketplacePlaceholderImage } from "@/components/marketplace/placeholder-image";
import { cn } from "@/lib/utils";

export function ListingPreviewImage({
  imageUrl,
  title,
  className,
}: {
  imageUrl: string | null | undefined;
  title: string;
  className?: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn("relative isolate overflow-hidden bg-secondary", className)}>
      <MarketplacePlaceholderImage kind="property" className="absolute inset-0" />
      {imageUrl && !failed && (
        <Image
          src={imageUrl}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          loading="lazy"
          referrerPolicy="no-referrer"
          className={cn(
            "object-contain transition-opacity duration-300 motion-reduce:transition-none",
            loaded ? "opacity-100" : "opacity-0",
          )}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
