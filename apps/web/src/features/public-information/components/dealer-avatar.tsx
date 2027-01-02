"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/utils";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase();
}

export function DealerAvatar({
  name,
  imageUrl,
  fullyVerified,
  verifiedLabel,
  className,
}: {
  name: string;
  imageUrl: string | null;
  fullyVerified: boolean;
  verifiedLabel: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(imageUrl && failedUrl !== imageUrl);
  return (
    <div
      aria-label={fullyVerified ? `${name}, ${verifiedLabel}` : name}
      role="img"
      className={cn(
        "flex items-center justify-center overflow-hidden text-primary",
        !showPhoto && "dealer-directory-avatar",
        className,
      )}
    >
      {imageUrl && failedUrl !== imageUrl ? (
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          referrerPolicy="no-referrer"
          className="object-cover object-top"
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="select-none font-heading text-[clamp(6rem,12vw,10rem)] leading-none font-medium tracking-[-0.08em] text-primary/10"
        >
          {getInitials(name) || "G"}
        </span>
      )}
    </div>
  );
}
