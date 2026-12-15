"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PublicNavigation } from "@/components/layout/public-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SessionControls } from "@/features/auth/components/session-controls";

const routeTitles = [
  ["/dashboard", "dashboard"],
  ["/account/privacy-requests", "privacyRequests"],
  ["/account", "account"],
  ["/saved-listings", "savedListings"],
  ["/saved-searches", "savedSearches"],
  ["/viewing-requests", "viewingRequests"],
  ["/seller/onboarding", "sellerOnboarding"],
  ["/seller/listings/drafts", "sellerListingDrafts"],
  ["/seller/listings/in-review", "sellerListingReview"],
  ["/seller/listings/appeals", "sellerListingAppeals"],
  ["/seller/listings", "sellerListings"],
  ["/seller/goods/reviews", "sellerGoodsReviews"],
  ["/seller/goods/listings", "sellerGoodsListings"],
  ["/seller/goods", "sellerGoods"],
  ["/seller/enquiries", "sellerEnquiries"],
  ["/seller/viewing-requests", "sellerViewingRequests"],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const t = useTranslations("ProtectedNav");
  const servicesT = useTranslations("Services");
  const isListingEditor =
    pathname === "/seller/listings/new" ||
    (/^\/seller\/listings\/[^/]+$/.test(pathname) &&
      pathname !== "/seller/listings/in-review" &&
      pathname !== "/seller/listings/appeals");
  const titleKey = isListingEditor
    ? "sellerListingDrafts"
    : routeTitles.find(([href]) => pathname === href || pathname.startsWith(`${href}/`))?.[1];

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="flex min-w-0 flex-1 items-center gap-2 px-3 sm:px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1" />
        <h1 className="truncate text-sm font-semibold sm:text-base">
          {pathname.startsWith("/provider/service-enquiries")
            ? servicesT("inboxTitle")
            : pathname.startsWith("/provider/services")
              ? servicesT("providerServicesTitle")
              : t(titleKey ?? "dashboard")}
        </h1>
      </div>
      <div className="flex shrink-0 items-center gap-1 px-3 sm:gap-2 sm:px-4">
        <PublicNavigation />
        <LanguageSwitcher />
        <ThemeToggle />
        <SessionControls />
      </div>
    </header>
  );
}
