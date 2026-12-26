import Link from "next/link";
import { ArrowUpRight, BadgeCheck, MapPin } from "lucide-react";
import type { PublicDealerDirectoryItem } from "@repo/contracts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { DealerAvatar } from "./dealer-avatar";

type DealerCardCopy = {
  profileType: string;
  verifiedLabel: string;
  viewProfile: string;
  viewProfileFor: string;
};

export function DealerCard({ dealer, copy }: { dealer: PublicDealerDirectoryItem; copy: DealerCardCopy }) {
  const displayName = dealer.businessName || dealer.fullName;
  const businessType = dealer.businessType?.includes("_")
    ? dealer.businessType
        .split("_")
        .map((part) => part.charAt(0) + part.slice(1).toLocaleLowerCase())
        .join(" ")
    : dealer.businessType;

  return (
    <Card className="dealer-directory-card group/card h-full border border-border/70 bg-card/80 p-0 shadow-xs ring-0">
      <div className="relative isolate h-80 overflow-hidden border-b border-border/60 bg-linear-to-br from-brand/10 via-muted/60 to-brand-gold/10 sm:h-96 lg:h-[26rem]">
        <div aria-hidden="true" className="absolute -top-12 -right-8 size-48 rounded-full border border-brand/10" />
        <div aria-hidden="true" className="absolute -top-4 -right-1 size-32 rounded-full border border-brand/10" />
        <div className="absolute inset-0 flex items-center justify-center">
          <DealerAvatar
            name={displayName}
            imageUrl={dealer.avatarUrl}
            fullyVerified={dealer.fullyVerified}
            verifiedLabel={copy.verifiedLabel}
            className="absolute inset-0 bg-transparent"
          />
        </div>
        <div className="absolute inset-x-4 top-4 z-10 flex flex-wrap items-start justify-between gap-2 sm:inset-x-5 sm:top-5">
          <Badge
            variant="secondary"
            className="border border-border/70 bg-card/90 px-3 py-1.5 text-xs shadow-xs backdrop-blur-sm"
          >
            {copy.profileType}
          </Badge>
          {dealer.fullyVerified && (
            <Badge
              variant="secondary"
              className="gap-1.5 border border-border/70 bg-card/90 px-2.5 py-1.5 shadow-xs backdrop-blur-sm"
            >
              <span className="flex size-4 items-center justify-center rounded-full border-2 border-card bg-verified text-white shadow-sm">
                <BadgeCheck
                  aria-hidden="true"
                  className="size-3 rounded-full border border-verified bg-verified text-white drop-shadow-sm"
                  strokeWidth={2.5}
                />
              </span>
              {copy.verifiedLabel}
            </Badge>
          )}
        </div>
      </div>

      <CardHeader className="gap-1 px-5 sm:px-6">
        <CardTitle className="font-heading text-2xl leading-tight tracking-tight wrap-anywhere flex items-center gap-1 relative">
          {displayName}

          <span className="flex size-6 mb-2.5 items-center justify-center rounded-full border-2 border-card bg-verified text-white shadow-sm">
            <BadgeCheck
              aria-hidden="true"
              className="size-5 rounded-full border border-verified bg-verified text-white drop-shadow-sm"
              strokeWidth={2.5}
            />
          </span>
        </CardTitle>
        {dealer.businessName && <CardDescription className="wrap-anywhere">{dealer.fullName}</CardDescription>}
        <p className="pt-1 text-xs text-muted-foreground">@{dealer.username}</p>
      </CardHeader>
      <CardContent className="flex-1 space-y-4 px-5 sm:px-6">
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>{[dealer.cityName, dealer.stateName].join(", ")}</span>
        </p>
        {/* {businessType && (
          <p className="w-fit rounded-md bg-muted/70 px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
            {businessType}
          </p>
        )}
        {dealer.bio && <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">{dealer.bio}</p>} */}
      </CardContent>
      <CardFooter className="flex-col items-stretch gap-3 border-t border-border/60 bg-transparent px-5 py-4 sm:px-6">
        <Link
          href={`/dealers/${encodeURIComponent(dealer.username)}`}
          aria-label={copy.viewProfileFor}
          className={buttonVariants({ className: "w-full justify-between" })}
        >
          {copy.viewProfile}
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </CardFooter>
    </Card>
  );
}
