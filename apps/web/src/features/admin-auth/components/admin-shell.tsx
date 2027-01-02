"use client";

import { useQueryClient } from "@tanstack/react-query";
import type { LucideIcon } from "lucide-react";
import {
  ClipboardCheckIcon,
  CopyCheckIcon,
  FlagIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  MegaphoneIcon,
  PackageIcon,
  PhoneIcon,
  Settings2Icon,
  ShieldCheckIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

import { ApiClientError } from "@repo/api-client";
import type { AdminAccessResponse, SessionResponse } from "@repo/contracts";
import { BrandLogo } from "@/components/layout/brand-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { AdminUserMenu } from "@/features/admin-auth/components/admin-user-menu";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";
import {
  adminSessionActivityIntervalMs,
  createAdminSessionMonitor,
} from "@/features/admin-auth/lib/admin-session-monitor";
import { subscribeToSignOut } from "@/features/auth/lib/auth-sync";
import { useSignOut } from "@/features/auth/lib/use-sign-out";

type AdminGrant = AdminAccessResponse["grants"][number];

function AdminSidebarLink({
  href,
  label,
  icon: Icon,
  active,
  pathname,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  pathname: string;
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={label}
        isActive={active}
        render={<Link href={href} aria-current={pathname === href ? "page" : active ? "location" : undefined} />}
        className="h-10 rounded-lg px-3 text-sidebar-foreground/75 transition-colors hover:text-sidebar-foreground data-active:bg-primary/10 data-active:font-medium data-active:text-primary"
      >
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AdminShell({ grants, children }: Readonly<{ grants: AdminGrant[]; children: ReactNode }>) {
  const t = useTranslations("AdminAuth");
  const duplicatesT = useTranslations("AdminDuplicates");
  const moderationT = useTranslations("AdminModeration");
  const configurationT = useTranslations("AdminConfiguration");
  const enquiriesT = useTranslations("AdminEnquiries");
  const auditLogsT = useTranslations("AdminAuditLogs");
  const verificationsT = useTranslations("AdminVerifications");
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionResponse["user"] | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const canAccessSupport = grants.some((grant) => grant.permission === "USER_SUPPORT" && grant.scopeType === "GLOBAL");
  const canVerifySellers = grants.some((grant) => grant.permission === "SELLER_VERIFICATION");
  const canModerateListings = grants.some((grant) => grant.permission === "LISTING_MODERATION");
  const canConfigureCatalog = grants.some((grant) => grant.permission === "CONFIGURATION");
  const canManageGlobalCatalog = grants.some(
    (grant) => grant.permission === "CONFIGURATION" && grant.scopeType === "GLOBAL",
  );
  const canReadAuditLogs = grants.some((grant) => grant.permission === "AUDIT_READ" && grant.scopeType === "GLOBAL");
  const logoutMutation = useSignOut("admin");

  useEffect(() => {
    sessionStorage.removeItem("admin-resume-attempted");
    const unsubscribeSignOut = subscribeToSignOut("admin", () => {
      void (async () => {
        await queryClient.cancelQueries();
        queryClient.clear();
        setUser(null);
        router.replace("/admin/login");
        router.refresh();
      })();
    });
    const monitor = createAdminSessionMonitor({
      getSession: adminAuthApi.getSession,
      refresh: (activity) => adminAuthApi.refresh({ activity }),
      isUnauthorized: (error) => error instanceof ApiClientError && error.status === 401,
      onSession: (session) => {
        setUser(session.user);
        setSessionError(false);
      },
      onExpired: () => {
        queryClient.clear();
        router.replace("/admin/login");
        router.refresh();
      },
      onError: () => setSessionError(true),
    });
    const resumeVisibleTab = () => {
      if (document.visibilityState === "visible") void monitor.load();
    };
    document.addEventListener("pointerdown", monitor.recordActivity);
    document.addEventListener("keydown", monitor.recordActivity);
    document.addEventListener("visibilitychange", resumeVisibleTab);
    const timer = window.setInterval(
      () => monitor.tick(document.visibilityState === "visible"),
      adminSessionActivityIntervalMs,
    );
    void monitor.load();
    return () => {
      unsubscribeSignOut();
      monitor.dispose();
      document.removeEventListener("pointerdown", monitor.recordActivity);
      document.removeEventListener("keydown", monitor.recordActivity);
      document.removeEventListener("visibilitychange", resumeVisibleTab);
      window.clearInterval(timer);
    };
  }, [queryClient, router]);

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 16)",
        } as CSSProperties
      }
    >
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="border-b border-sidebar-border/80 px-4 py-2">
          <Link
            href="/admin"
            aria-label={t("brand")}
            className="flex flex-col items-start gap-2 rounded-lg text-sidebar-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <BrandLogo className="h-12 w-24" />
          </Link>
        </SidebarHeader>
        <SidebarContent className="gap-1 py-3">
          <SidebarGroup className="px-3 py-1.5">
            <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
              {t("overviewGroup")}
            </SidebarGroupLabel>
            <SidebarMenu>
              <AdminSidebarLink
                href="/admin"
                label={t("dashboard")}
                icon={LayoutDashboardIcon}
                active={pathname === "/admin"}
                pathname={pathname}
              />
            </SidebarMenu>
          </SidebarGroup>
          {canAccessSupport && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("supportGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/support"
                  label={t("support")}
                  icon={UsersIcon}
                  active={pathname.startsWith("/admin/support")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/privacy-requests"
                  label={t("privacyRequests")}
                  icon={LockKeyholeIcon}
                  active={pathname.startsWith("/admin/privacy-requests")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/phone-verifications"
                  label={t("phoneVerifications")}
                  icon={PhoneIcon}
                  active={pathname.startsWith("/admin/phone-verifications")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/enquiries"
                  label={enquiriesT("title")}
                  icon={ClipboardCheckIcon}
                  active={pathname.startsWith("/admin/enquiries")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canVerifySellers && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {verificationsT("title")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/verifications"
                  label={verificationsT("title")}
                  icon={ShieldCheckIcon}
                  active={pathname.startsWith("/admin/verifications")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("propertyModerationGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/listings"
                  label={t("listingModeration")}
                  icon={ClipboardCheckIcon}
                  active={pathname.startsWith("/admin/listings")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/duplicates/candidates"
                  label={duplicatesT("candidatesTitle")}
                  icon={CopyCheckIcon}
                  active={pathname.startsWith("/admin/duplicates/candidates")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/duplicates/appeals"
                  label={duplicatesT("appealsTitle")}
                  icon={CopyCheckIcon}
                  active={pathname.startsWith("/admin/duplicates/appeals")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("contentModerationGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/moderation/reports"
                  label={moderationT("reportsTitle")}
                  icon={FlagIcon}
                  active={pathname.startsWith("/admin/moderation/reports")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/moderation/reviews"
                  label={moderationT("reviewsTitle")}
                  icon={ClipboardCheckIcon}
                  active={pathname.startsWith("/admin/moderation/reviews")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("goodsModerationGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/goods"
                  label={t("goodsModeration")}
                  icon={PackageIcon}
                  active={pathname === "/admin/goods" || pathname.startsWith("/admin/goods/")}
                  pathname={pathname}
                />
                <AdminSidebarLink
                  href="/admin/goods-duplicates"
                  label={t("goodsDuplicateReview")}
                  icon={CopyCheckIcon}
                  active={pathname.startsWith("/admin/goods-duplicates")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("serviceModerationGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/services"
                  label={t("serviceModeration")}
                  icon={WrenchIcon}
                  active={pathname.startsWith("/admin/services")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canConfigureCatalog && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {t("configurationGroup")}
              </SidebarGroupLabel>
              <SidebarMenu>
                {canManageGlobalCatalog && (
                  <AdminSidebarLink
                    href="/admin/configuration/property-types"
                    label={configurationT("propertyTypesTitle")}
                    icon={Settings2Icon}
                    active={pathname.startsWith("/admin/configuration/property-types")}
                    pathname={pathname}
                  />
                )}
                <AdminSidebarLink
                  href="/admin/configuration/localities"
                  label={configurationT("localitiesTitle")}
                  icon={Settings2Icon}
                  active={pathname.startsWith("/admin/configuration/localities")}
                  pathname={pathname}
                />
                {canManageGlobalCatalog && (
                  <AdminSidebarLink
                    href="/admin/configuration/service-categories"
                    label={configurationT("serviceCategoriesTitle")}
                    icon={WrenchIcon}
                    active={pathname.startsWith("/admin/configuration/service-categories")}
                    pathname={pathname}
                  />
                )}
                {canManageGlobalCatalog && (
                  <AdminSidebarLink
                    href="/admin/advertisements"
                    label={configurationT("tickerCampaignsTitle")}
                    icon={MegaphoneIcon}
                    active={pathname.startsWith("/admin/advertisements")}
                    pathname={pathname}
                  />
                )}
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canReadAuditLogs && (
            <SidebarGroup className="px-3 py-1.5">
              <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
                {auditLogsT("group")}
              </SidebarGroupLabel>
              <SidebarMenu>
                <AdminSidebarLink
                  href="/admin/audit-logs"
                  label={auditLogsT("title")}
                  icon={HistoryIcon}
                  active={pathname.startsWith("/admin/audit-logs")}
                  pathname={pathname}
                />
              </SidebarMenu>
            </SidebarGroup>
          )}
          <SidebarGroup className="px-3 py-1.5">
            <SidebarGroupLabel className="h-8 px-2 text-xs font-semibold tracking-wide text-muted-foreground">
              {t("accessTitle")}
            </SidebarGroupLabel>
            <ul className="space-y-3 px-2 text-sm" aria-label={t("accessTitle")}>
              {grants.map((grant) => {
                const scopeKey =
                  grant.scopeType === "CITY" ? `${grant.countryCode}-${grant.stateCode}-${grant.cityName}` : "global";
                return (
                  <li
                    key={`${grant.permission}-${scopeKey}`}
                    className="border-t border-sidebar-border/70 pt-3 first:border-0 first:pt-0"
                  >
                    <p className="font-medium text-sidebar-foreground">{t(`permissions.${grant.permission}`)}</p>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {grant.scopeType === "GLOBAL"
                        ? t("globalScope")
                        : t("cityScope", {
                            city: grant.cityName,
                            state: grant.stateCode,
                            country: grant.countryCode,
                          })}
                    </p>
                  </li>
                );
              })}
            </ul>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border/80 px-3 py-3">
          <AdminUserMenu
            user={user}
            sidebar
            signingOut={logoutMutation.isPending}
            onSignOut={() => logoutMutation.mutate()}
          />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex min-h-dvh min-w-0 flex-col bg-background">
        <WorkspaceHeader title={t("workspace")}>
          <LanguageSwitcher />
          <ThemeToggle />
          <AdminUserMenu user={user} signingOut={logoutMutation.isPending} onSignOut={() => logoutMutation.mutate()} />
        </WorkspaceHeader>
        <main className="flex w-full min-w-0 flex-1 flex-col bg-background px-4 py-7 sm:px-6 sm:py-9 lg:px-8 xl:px-10">
          {(logoutMutation.isError || sessionError) && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>
                {logoutMutation.isError ? t("errors.signOutFailed") : t("errors.requestFailed")}
              </AlertDescription>
            </Alert>
          )}
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
