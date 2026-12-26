import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

export const marketplaceCardTitleLinkClassName =
  "rounded-sm underline-offset-4 group-hover/card:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function MarketplaceCardArrowLink({ href, titleId }: { href: string; titleId: string }) {
  return (
    <Link
      href={href}
      aria-labelledby={titleId}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary text-primary transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
