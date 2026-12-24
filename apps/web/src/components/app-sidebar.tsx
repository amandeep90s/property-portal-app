"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  BadgeCheck,
  BookmarkIcon,
  Building2Icon,
  CalendarCheck,
  CalendarClockIcon,
  CircleX,
  ClipboardListIcon,
  FilePenLine,
  LayoutDashboardIcon,
  MessageSquareText,
  PackageIcon,
  PackageCheck,
  PhoneIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserRoundIcon,
  WrenchIcon,
} from "lucide-react";
import { NavUser } from "@/components/nav-user";
import { useAccountCapabilities } from "@/features/account/lib/use-account-capabilities";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const accountLinks = [
  { href: "/account", key: "account", icon: UserRoundIcon },
  { href: "/account/mobile-verification", key: "mobileVerification", icon: PhoneIcon },
  { href: "/account/settings", key: "settings", icon: SettingsIcon },
  { href: "/account/privacy-requests", key: "privacyRequests", icon: ShieldCheckIcon },
] as const;

const activityLinks = [
  { href: "/saved-listings", key: "savedListings", icon: BookmarkIcon },
  { href: "/saved-searches", key: "savedSearches", icon: SearchIcon },
  { href: "/viewing-requests", key: "viewingRequests", icon: CalendarClockIcon },
] as const;

const sellerLinks = [
  { href: "/seller/onboarding", key: "sellerOnboarding", icon: ClipboardListIcon },
  { href: "/seller/listings/drafts", key: "sellerListingDrafts", icon: FilePenLine },
  { href: "/seller/listings/in-review", key: "sellerListingReview", icon: CalendarClockIcon },
  { href: "/seller/listings", key: "sellerActiveListings", icon: BadgeCheck },
  { href: "/seller/listings/appeals", key: "sellerListingAppeals", icon: CircleX },
  { href: "/seller/goods", key: "sellerGoods", icon: PackageIcon },
  { href: "/seller/goods/reviews", key: "sellerGoodsReviews", icon: CalendarClockIcon },
  { href: "/seller/goods/listings", key: "sellerGoodsListings", icon: PackageCheck },
  { href: "/seller/goods-enquiries", key: "sellerGoodsEnquiries", icon: MessageSquareText },
  { href: "/seller/enquiries", key: "sellerEnquiries", icon: MessageSquareText },
  { href: "/seller/viewing-requests", key: "sellerViewingRequests", icon: CalendarCheck },
] as const;

function isSellerLinkActive(pathname: string, href: string) {
  if (href === "/seller/goods") {
    return (
      (pathname === href || pathname.startsWith(`${href}/`)) &&
      pathname !== "/seller/goods/reviews" &&
      pathname !== "/seller/goods/listings"
    );
  }
  if (href === "/seller/listings") return pathname === href;
  if (href === "/seller/listings/drafts") {
    return (
      pathname === href ||
      pathname === "/seller/listings/new" ||
      (/^\/seller\/listings\/[^/]+$/.test(pathname) &&
        pathname !== "/seller/listings/in-review" &&
        pathname !== "/seller/listings/appeals")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppSidebar({ ...props }: ComponentProps<typeof Sidebar>) {
  const t = useTranslations("ProtectedNav");
  const servicesT = useTranslations("Services");
  const pathname = usePathname();
  const { isSeller, isServiceProvider } = useAccountCapabilities();

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
        <Link href="/" className="flex items-center gap-3 rounded-md text-sm font-semibold text-sidebar-foreground">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Building2Icon className="size-4" aria-hidden="true" />
          </span>
          <span>{t("brand")}</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("groupOverview")}</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip={t("dashboard")}
                isActive={pathname === "/dashboard"}
                render={<Link href="/dashboard" />}
              >
                <LayoutDashboardIcon aria-hidden="true" />
                <span>{t("dashboard")}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{t("groupAccount")}</SidebarGroupLabel>
          <SidebarMenu>
            {accountLinks.map(({ href, key, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  tooltip={t(key)}
                  isActive={pathname === href || pathname.startsWith(`${href}/`)}
                  render={<Link href={href} />}
                >
                  <Icon aria-hidden="true" />
                  <span>{t(key)}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{t("groupActivity")}</SidebarGroupLabel>
          <SidebarMenu>
            {activityLinks.map(({ href, key, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  tooltip={t(key)}
                  isActive={pathname === href || pathname.startsWith(`${href}/`)}
                  render={<Link href={href} />}
                >
                  <Icon aria-hidden="true" />
                  <span>{t(key)}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        {isSeller && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("groupPropertyListings")}</SidebarGroupLabel>
            <SidebarMenu>
              {sellerLinks
                .filter(({ href }) => href === "/seller/onboarding" || href.startsWith("/seller/listings"))
                .map(({ href, key, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      tooltip={t(key)}
                      isActive={isSellerLinkActive(pathname, href)}
                      render={<Link href={href} />}
                    >
                      <Icon aria-hidden="true" />
                      <span>{t(key)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        {isSeller && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("groupPropertyLeads")}</SidebarGroupLabel>
            <SidebarMenu>
              {sellerLinks
                .filter(({ href }) => href === "/seller/enquiries" || href === "/seller/viewing-requests")
                .map(({ href, key, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      tooltip={t(key)}
                      isActive={isSellerLinkActive(pathname, href)}
                      render={<Link href={href} />}
                    >
                      <Icon aria-hidden="true" />
                      <span>{t(key)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        {isSeller && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("groupGoods")}</SidebarGroupLabel>
            <SidebarMenu>
              {sellerLinks
                .filter(({ href }) => href.startsWith("/seller/goods"))
                .map(({ href, key, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      tooltip={t(key)}
                      isActive={isSellerLinkActive(pathname, href)}
                      render={<Link href={href} />}
                    >
                      <Icon aria-hidden="true" />
                      <span>{t(key)}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroup>
        )}
        {isServiceProvider && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("groupServices")}</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={servicesT("providerOnboardingTitle")}
                  isActive={pathname === "/provider/onboarding"}
                  render={<Link href="/provider/onboarding" />}
                >
                  <ShieldCheckIcon aria-hidden="true" />
                  <span>{servicesT("providerOnboardingTitle")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={servicesT("providerServicesTitle")}
                  isActive={pathname === "/provider/services"}
                  render={<Link href="/provider/services" />}
                >
                  <WrenchIcon aria-hidden="true" />
                  <span>{servicesT("providerServicesTitle")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={servicesT("inboxTitle")}
                  isActive={pathname === "/provider/service-enquiries"}
                  render={<Link href="/provider/service-enquiries" />}
                >
                  <ClipboardListIcon aria-hidden="true" />
                  <span>{servicesT("inboxTitle")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
