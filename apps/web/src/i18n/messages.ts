import type { AbstractIntlMessages } from "next-intl";

export const rootClientNamespaces = [
  "Auth",
  "DeleteConfirmation",
  "DemoPromotions",
  "Language",
  "MarketplaceImages",
  "NavUser",
  "Notifications",
  "PublicNavigation",
  "Theme",
] as const;

export const siteClientNamespaces = [
  ...rootClientNamespaces,
  "Combobox",
  "Contact",
  "DealerDirectory",
  "GoodsEnquiry",
  "GoodsPublic",
  "Home",
  "ListingDetail",
  "ListingDuplicateReport",
  "ListingEnquiry",
  "ListingReview",
  "Listings",
  "ProfileReview",
  "PublicPages",
  "PublicReviews",
  "SavedListings",
  "SellerProfile",
  "ServiceReview",
  "Services",
] as const;

export const protectedClientNamespaces = [
  ...rootClientNamespaces,
  "Account",
  "AccountPhoneVerification",
  "AccountSettings",
  "ChangePassword",
  "Combobox",
  "Dashboard",
  "GoodsEnquiry",
  "GoodsPublic",
  "Home",
  "ListingDetail",
  "ListingEnquiry",
  "Listings",
  "PrivacyRequests",
  "ProtectedNav",
  "ProviderOnboarding",
  "PublicReviews",
  "SavedListings",
  "SavedSearches",
  "SellerEnquiries",
  "SellerGoods",
  "SellerGoodsListings",
  "SellerGoodsReviews",
  "SellerListControls",
  "SellerListings",
  "SellerOnboarding",
  "SellerWorkspace",
  "Services",
  "ViewingRequests",
] as const;

export const adminClientNamespaces = [
  ...rootClientNamespaces,
  "Account",
  "AdminAuth",
  "AdminAuditLogs",
  "AdminConfiguration",
  "AdminDuplicates",
  "AdminEnquiries",
  "AdminGoods",
  "AdminGoodsDuplicates",
  "AdminListings",
  "AdminModeration",
  "AdminPhoneVerifications",
  "AdminServices",
  "AdminSupport",
  "AdminTickerCampaigns",
  "AdminVerifications",
  "Combobox",
  "PrivacyRequests",
  "SellerGoods",
  "SellerListings",
] as const;

export const adminAuthClientNamespaces = [...rootClientNamespaces, "AdminAuth", "PublicPages"] as const;

export function pickMessages(messages: AbstractIntlMessages, namespaces: readonly string[]): AbstractIntlMessages {
  const picked: AbstractIntlMessages = {};
  for (const namespace of namespaces) {
    if (namespace in messages) {
      picked[namespace] = messages[namespace];
    }
  }
  return picked;
}
