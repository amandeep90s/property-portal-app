"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { PublicNavigation } from "@/components/layout/public-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { SessionControls } from "@/features/auth/components/session-controls";

const routeTitles = [
  ["/dashboard", "dashboard"],
  ["/account/privacy-requests", "privacyRequests"],
  ["/account/mobile-verification", "mobileVerification"],
  ["/account/settings", "settings"],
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
  ["/seller/goods-enquiries", "sellerGoodsEnquiries"],
  ["/seller/enquiries", "sellerEnquiries"],
  ["/seller/viewing-requests", "sellerViewingRequests"],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const t = useTranslations("ProtectedNav");
  const servicesT = useTranslations("Services");
  const providerT = useTranslations("ProviderOnboarding");
  const passwordT = useTranslations("ChangePassword");
  const isListingEditor =
    pathname === "/seller/listings/new" ||
    (/^\/seller\/listings\/[^/]+$/.test(pathname) &&
      pathname !== "/seller/listings/in-review" &&
      pathname !== "/seller/listings/appeals");
  const titleKey = isListingEditor
    ? "sellerListingDrafts"
    : routeTitles.find(([href]) => pathname === href || pathname.startsWith(`${href}/`))?.[1];

  return (
    <WorkspaceHeader
      title={
        pathname === "/account/change-password"
          ? passwordT("title")
          : pathname.startsWith("/provider/onboarding")
            ? providerT("title")
            : pathname.startsWith("/provider/service-enquiries")
              ? servicesT("inboxTitle")
              : pathname.startsWith("/provider/services")
                ? servicesT("providerServicesTitle")
                : t(titleKey ?? "dashboard")
      }
    >
      <PublicNavigation />
      <LanguageSwitcher />
      <ThemeToggle />
      <SessionControls />
    </WorkspaceHeader>
  );
}
