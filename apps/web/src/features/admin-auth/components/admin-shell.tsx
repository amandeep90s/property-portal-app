"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { AdminAccessResponse, SessionResponse } from "@repo/contracts";
import {
  ClipboardCheckIcon,
  CopyCheckIcon,
  FlagIcon,
  LayoutDashboardIcon,
  LockKeyholeIcon,
  PackageIcon,
  PhoneIcon,
  Settings2Icon,
  ShieldCheckIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { AdminUserMenu } from "@/features/admin-auth/components/admin-user-menu";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";

type AdminGrant = AdminAccessResponse["grants"][number];

export function AdminShell({ grants, children }: Readonly<{ grants: AdminGrant[]; children: ReactNode }>) {
  const t = useTranslations("AdminAuth");
  const duplicatesT = useTranslations("AdminDuplicates");
  const moderationT = useTranslations("AdminModeration");
  const configurationT = useTranslations("AdminConfiguration");
  const enquiriesT = useTranslations("AdminEnquiries");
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
  const logoutMutation = useMutation({
    mutationFn: adminAuthApi.logout,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      router.replace("/admin/login");
      router.refresh();
    },
  });

  useEffect(() => {
    sessionStorage.removeItem("admin-resume-attempted");
    let active = true;
    let pending = false;
    let activity = false;
    const recordActivity = () => {
      activity = true;
    };
    const renew = async (includeActivity: boolean) => {
      if (pending) return;
      pending = true;
      if (includeActivity) activity = false;
      try {
        const session = await adminAuthApi.refresh({ activity: includeActivity });
        if (active) {
          setUser(session.user);
          setSessionError(false);
        }
      } catch (error) {
        if (includeActivity) activity = true;
        if (active && error instanceof ApiClientError && error.status === 401) {
          router.replace("/admin/login");
          router.refresh();
        } else if (active) {
          setSessionError(true);
        }
      } finally {
        pending = false;
      }
    };
    document.addEventListener("pointerdown", recordActivity);
    document.addEventListener("keydown", recordActivity);
    const resumeVisibleTab = () => {
      if (document.visibilityState === "visible") void renew(false);
    };
    document.addEventListener("visibilitychange", resumeVisibleTab);
    const timer = window.setInterval(
      () => {
        if (activity && document.visibilityState === "visible") void renew(true);
      },
      4 * 60 * 1000,
    );
    void renew(false);
    return () => {
      active = false;
      document.removeEventListener("pointerdown", recordActivity);
      document.removeEventListener("keydown", recordActivity);
      document.removeEventListener("visibilitychange", resumeVisibleTab);
      window.clearInterval(timer);
    };
  }, [router]);

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)",
          "--header-height": "calc(var(--spacing) * 14)",
        } as CSSProperties
      }
    >
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="border-b border-sidebar-border px-4 py-4">
          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-md text-sm font-semibold text-sidebar-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheckIcon className="size-4" aria-hidden="true" />
            </span>
            <span>{t("brand")}</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>{t("overviewGroup")}</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/admin"} render={<Link href="/admin" />}>
                  <LayoutDashboardIcon aria-hidden="true" />
                  <span>{t("dashboard")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
          {canAccessSupport && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("supportGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/support")}
                    render={<Link href="/admin/support" />}
                  >
                    <UsersIcon aria-hidden="true" />
                    <span>{t("support")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/privacy-requests")}
                    render={<Link href="/admin/privacy-requests" />}
                  >
                    <LockKeyholeIcon aria-hidden="true" />
                    <span>{t("privacyRequests")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/phone-verifications")}
                    render={<Link href="/admin/phone-verifications" />}
                  >
                    <PhoneIcon aria-hidden="true" />
                    <span>{t("phoneVerifications")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/enquiries")}
                    render={<Link href="/admin/enquiries" />}
                  >
                    <ClipboardCheckIcon aria-hidden="true" />
                    <span>{enquiriesT("title")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canVerifySellers && (
            <SidebarGroup>
              <SidebarGroupLabel>{verificationsT("title")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/verifications")}
                    render={<Link href="/admin/verifications" />}
                  >
                    <ShieldCheckIcon aria-hidden="true" />
                    <span>{verificationsT("title")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("propertyModerationGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/listings")}
                    render={<Link href="/admin/listings" />}
                  >
                    <ClipboardCheckIcon aria-hidden="true" />
                    <span>{t("listingModeration")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/duplicates/candidates")}
                    render={<Link href="/admin/duplicates/candidates" />}
                  >
                    <CopyCheckIcon aria-hidden="true" />
                    <span>{duplicatesT("candidatesTitle")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/duplicates/appeals")}
                    render={<Link href="/admin/duplicates/appeals" />}
                  >
                    <CopyCheckIcon aria-hidden="true" />
                    <span>{duplicatesT("appealsTitle")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("contentModerationGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/moderation/reports")}
                    render={<Link href="/admin/moderation/reports" />}
                  >
                    <FlagIcon aria-hidden="true" />
                    <span>{moderationT("reportsTitle")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/moderation/reviews")}
                    render={<Link href="/admin/moderation/reviews" />}
                  >
                    <ClipboardCheckIcon aria-hidden="true" />
                    <span>{moderationT("reviewsTitle")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("goodsModerationGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname === "/admin/goods" || pathname.startsWith("/admin/goods/")}
                    render={<Link href="/admin/goods" />}
                  >
                    <PackageIcon aria-hidden="true" />
                    <span>{t("goodsModeration")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/goods-duplicates")}
                    render={<Link href="/admin/goods-duplicates" />}
                  >
                    <CopyCheckIcon aria-hidden="true" />
                    <span>{t("goodsDuplicateReview")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canModerateListings && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("serviceModerationGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/services")}
                    render={<Link href="/admin/services" />}
                  >
                    <WrenchIcon aria-hidden="true" />
                    <span>{t("serviceModeration")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          )}
          {canConfigureCatalog && (
            <SidebarGroup>
              <SidebarGroupLabel>{t("configurationGroup")}</SidebarGroupLabel>
              <SidebarMenu>
                {canManageGlobalCatalog && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={pathname.startsWith("/admin/configuration/property-types")}
                      render={<Link href="/admin/configuration/property-types" />}
                    >
                      <Settings2Icon aria-hidden="true" />
                      <span>{configurationT("propertyTypesTitle")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/configuration/localities")}
                    render={<Link href="/admin/configuration/localities" />}
                  >
                    <Settings2Icon aria-hidden="true" />
                    <span>{configurationT("localitiesTitle")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {canManageGlobalCatalog && (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={pathname.startsWith("/admin/configuration/service-categories")}
                      render={<Link href="/admin/configuration/service-categories" />}
                    >
                      <WrenchIcon aria-hidden="true" />
                      <span>{configurationT("serviceCategoriesTitle")}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroup>
          )}
          <SidebarGroup>
            <SidebarGroupLabel>{t("accessTitle")}</SidebarGroupLabel>
            <ul className="space-y-2 px-2 text-sm" aria-label={t("accessTitle")}>
              {grants.map((grant) => {
                const scopeKey =
                  grant.scopeType === "CITY" ? `${grant.countryCode}-${grant.stateCode}-${grant.cityName}` : "global";
                return (
                  <li key={`${grant.permission}-${scopeKey}`}>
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
        <SidebarFooter className="border-t border-sidebar-border">
          <AdminUserMenu
            user={user}
            sidebar
            signingOut={logoutMutation.isPending}
            onSignOut={() => logoutMutation.mutate()}
          />
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex min-h-dvh min-w-0 flex-col">
        <WorkspaceHeader title={t("workspace")}>
          <LanguageSwitcher />
          <ThemeToggle />
          <AdminUserMenu user={user} signingOut={logoutMutation.isPending} onSignOut={() => logoutMutation.mutate()} />
        </WorkspaceHeader>
        <main className="flex w-full min-w-0 flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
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
