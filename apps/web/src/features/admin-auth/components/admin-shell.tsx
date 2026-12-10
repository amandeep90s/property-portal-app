"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import type { AdminAccessResponse } from "@repo/contracts";
import {
  ClipboardCheckIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  Settings2Icon,
  ShieldCheckIcon,
  UsersIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { adminAuthApi } from "@/features/admin-auth/lib/admin-auth-api";

type AdminGrant = AdminAccessResponse["grants"][number];

export function AdminShell({ grants, children }: Readonly<{ grants: AdminGrant[]; children: ReactNode }>) {
  const t = useTranslations("AdminAuth");
  const router = useRouter();
  const pathname = usePathname();
  const [sessionError, setSessionError] = useState(false);
  const canAccessSupport = grants.some((grant) => grant.permission === "USER_SUPPORT" && grant.scopeType === "GLOBAL");
  const canModerateListings = grants.some((grant) => grant.permission === "LISTING_MODERATION");
  const canConfigureCatalog = grants.some((grant) => grant.permission === "CONFIGURATION");
  const logoutMutation = useMutation({
    mutationFn: adminAuthApi.logout,
    onSuccess: () => {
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
        await adminAuthApi.refresh({ activity: includeActivity });
        if (active) setSessionError(false);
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
            <SidebarGroupLabel>{t("workspace")}</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton isActive={pathname === "/admin"} render={<Link href="/admin" />}>
                  <LayoutDashboardIcon aria-hidden="true" />
                  <span>{t("dashboard")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {canAccessSupport && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/support")}
                    render={<Link href="/admin/support" />}
                  >
                    <UsersIcon aria-hidden="true" />
                    <span>{t("support")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {canModerateListings && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/listings")}
                    render={<Link href="/admin/listings" />}
                  >
                    <ClipboardCheckIcon aria-hidden="true" />
                    <span>{t("listingModeration")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              {canConfigureCatalog && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={pathname.startsWith("/admin/configuration")}
                    render={<Link href="/admin/configuration" />}
                  >
                    <Settings2Icon aria-hidden="true" />
                    <span>{t("configuration")}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
          </SidebarGroup>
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
      </Sidebar>
      <SidebarInset className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:px-4">
          <SidebarTrigger className="-ml-1" />
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base">{t("workspace")}</h1>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={logoutMutation.isPending ? t("signingOut") : t("signOut")}
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            <LogOutIcon aria-hidden="true" />
            <span className="hidden sm:inline">{logoutMutation.isPending ? t("signingOut") : t("signOut")}</span>
          </Button>
        </header>
        <main className="flex flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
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
