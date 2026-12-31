"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export function SellerBio({ bio }: { bio: string }) {
  const t = useTranslations("SellerProfile");
  const contentId = useId();
  const measurement = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const element = measurement.current;
    if (!element) return;
    const measure = () => setIsTruncated(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [bio]);

  const textClass = "text-sm leading-6 whitespace-pre-wrap text-muted-foreground wrap-anywhere";
  return (
    <div className="relative space-y-2">
      <p
        ref={measurement}
        aria-hidden="true"
        className={cn(textClass, "pointer-events-none invisible absolute inset-x-0 top-0 line-clamp-5")}
      >
        {bio}
      </p>
      <p id={contentId} className={cn(textClass, !expanded && "line-clamp-5")}>
        {bio}
      </p>
      {isTruncated && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          className="rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          onClick={() => setExpanded(!expanded)}
        >
          {t(expanded ? "showLess" : "readMore")}
        </button>
      )}
    </div>
  );
}
