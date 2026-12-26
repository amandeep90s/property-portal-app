import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
};

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <span aria-hidden="true" className={cn("relative inline-block shrink-0", className)}>
      <Image
        alt="Grihzo"
        className="object-contain dark:hidden"
        fill
        sizes="160px"
        src="/brand/grihzo-light-logo.png"
        loading="eager"
      />
      <Image
        alt="Grihzo"
        className="hidden object-contain dark:block"
        fill
        sizes="160px"
        src="/brand/grihzo-dark-logo.png"
        loading="eager"
      />
    </span>
  );
}
