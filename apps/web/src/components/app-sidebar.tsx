"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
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

const sellerPropertyLinks = [
  { href: "/seller/onboarding", key: "sellerOnboarding", icon: ClipboardListIcon },
  { href: "/seller/listings/drafts", key: "sellerListingDrafts", icon: FilePenLine },
  { href: "/seller/listings/in-review", key: "sellerListingReview", icon: CalendarClockIcon },
  { href: "/seller/listings", key: "sellerActiveListings", icon: BadgeCheck },
  { href: "/seller/listings/appeals", key: "sellerListingAppeals", icon: CircleX },
] as const;

const sellerGoodsLinks = [
  { href: "/seller/goods", key: "sellerGoods", icon: PackageIcon },
  { href: "/seller/goods/reviews", key: "sellerGoodsReviews", icon: CalendarClockIcon },
  { href: "/seller/goods/listings", key: "sellerGoodsListings", icon: PackageCheck },
  { href: "/seller/goods-enquiries", key: "sellerGoodsEnquiries", icon: MessageSquareText },
] as const;

const sellerLeadLinks = [
  { href: "/seller/enquiries", key: "sellerEnquiries", icon: MessageSquareText },
  { href: "/seller/viewing-requests", key: "sellerViewingRequests", icon: CalendarCheck },
] as const;

type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
};

function NavigationGroup({ title, items }: { title: string; items: NavigationItem[] }) {
  return (
    <SidebarGroup className="px-3 py-1.5">
      <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
        {title}
      </SidebarGroupLabel>
      <SidebarMenu className="gap-0.5">
        {items.map(({ href, label, icon: Icon, active }) => (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              tooltip={label}
              isActive={active}
              render={<Link href={href} aria-current={active ? "page" : undefined} />}
              className={
                active
                  ? "h-10 rounded-lg px-3 font-medium data-active:bg-primary/10 data-active:text-primary hover:bg-primary/15 hover:text-primary"
                  : "h-10 rounded-lg px-3 text-muted-foreground hover:text-foreground"
              }
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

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
  const isRouteActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isAccountLinkActive = (href: string) => (href === "/account" ? pathname === href : isRouteActive(href));
  const dashboardItems = [
    { href: "/dashboard", label: t("dashboard"), icon: LayoutDashboardIcon, active: pathname === "/dashboard" },
  ];
  const accountItems = accountLinks.map(({ href, key, icon }) => ({
    href,
    label: t(key),
    icon,
    active: isAccountLinkActive(href),
  }));
  const activityItems = activityLinks.map(({ href, key, icon }) => ({
    href,
    label: t(key),
    icon,
    active: isRouteActive(href),
  }));
  const propertyItems = sellerPropertyLinks.map(({ href, key, icon }) => ({
    href,
    label: t(key),
    icon,
    active: isSellerLinkActive(pathname, href),
  }));
  const goodsItems = sellerGoodsLinks.map(({ href, key, icon }) => ({
    href,
    label: t(key),
    icon,
    active: isSellerLinkActive(pathname, href),
  }));
  const leadItems = sellerLeadLinks.map(({ href, key, icon }) => ({
    href,
    label: t(key),
    icon,
    active: isSellerLinkActive(pathname, href),
  }));
  const providerItems = [
    {
      href: "/provider/onboarding",
      label: servicesT("providerOnboardingTitle"),
      icon: ShieldCheckIcon,
      active: isRouteActive("/provider/onboarding"),
    },
    {
      href: "/provider/services",
      label: servicesT("providerServicesTitle"),
      icon: WrenchIcon,
      active: isRouteActive("/provider/services"),
    },
    {
      href: "/provider/service-enquiries",
      label: servicesT("inboxTitle"),
      icon: ClipboardListIcon,
      active: isRouteActive("/provider/service-enquiries"),
    },
  ];

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="border-b border-sidebar-border/80 px-5 py-5">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <Building2Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-heading text-lg font-medium tracking-tight">{t("brand")}</span>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              {isSeller ? t("sellerWorkspace") : t("groupAccount")}
            </span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="gap-1 py-3">
        <NavigationGroup title={t("groupOverview")} items={dashboardItems} />
        {isSeller && <NavigationGroup title={t("groupPropertyListings")} items={propertyItems} />}
        {isSeller && <NavigationGroup title={t("groupPropertyLeads")} items={leadItems} />}
        {isSeller && <NavigationGroup title={t("groupGoods")} items={goodsItems} />}
        {isServiceProvider && <NavigationGroup title={t("groupServices")} items={providerItems} />}
        <NavigationGroup title={t("groupAccount")} items={accountItems} />
        <NavigationGroup title={t("groupActivity")} items={activityItems} />
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border/80 px-3 py-3">
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
