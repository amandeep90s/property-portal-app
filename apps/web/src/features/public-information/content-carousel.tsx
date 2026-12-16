"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Carousel, CarouselContent, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

export function ContentCarousel({ label, children }: { label: string; children: ReactNode }) {
  const t = useTranslations("PublicPages");
  return (
    <Carousel opts={{ align: "start", duration: 0 }} aria-label={label} aria-roledescription={t("carousel")}>
      <CarouselContent>{children}</CarouselContent>
      <div className="mt-5 flex justify-end gap-2">
        <CarouselPrevious className="static" aria-label={t("previous")} />
        <CarouselNext className="static" aria-label={t("next")} />
      </div>
    </Carousel>
  );
}
