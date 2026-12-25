"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  BriefcaseBusiness,
  CircleUserRound,
  House,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Package,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { isPublicNavigationActive } from "@/components/layout/public-navigation-active";
import { authApi } from "@/features/auth/lib/auth-api";
import { authSessionQueryKey, useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { cn, getInitials } from "@/lib/utils";

const subscribeToPortalTarget = () => () => {};
const getPortalTargetSnapshot = () => document.body;
const getServerPortalTargetSnapshot = () => null;

export function SessionControls() {
  const t = useTranslations("Auth");
  const homeT = useTranslations("Home");
  const goodsT = useTranslations("GoodsPublic");
  const servicesT = useTranslations("Services");
  const navigationT = useTranslations("PublicNavigation");
  const portalTarget = useSyncExternalStore(
    subscribeToPortalTarget,
    getPortalTargetSnapshot,
    getServerPortalTargetSnapshot,
  );
  const router = useRouter();
  const pathname = usePathname();
  const homeActive = isPublicNavigationActive(pathname, "/");
  const browseActive = isPublicNavigationActive(pathname, "/listings");
  const browseCurrent = pathname === "/listings" ? "page" : browseActive ? "location" : undefined;
  const goodsActive = isPublicNavigationActive(pathname, "/goods");
  const goodsCurrent = pathname === "/goods" ? "page" : goodsActive ? "location" : undefined;
  const servicesActive = isPublicNavigationActive(pathname, "/services");
  const servicesCurrent = pathname === "/services" ? "page" : servicesActive ? "location" : undefined;
  const queryClient = useQueryClient();

  const sessionQuery = useAuthSessionQuery();
  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      queryClient.setQueryData(authSessionQueryKey, null);
      router.replace("/login");
      router.refresh();
    },
  });

  if (sessionQuery.isPending) {
    if (!portalTarget) return null;

    const loadingLabel = t("loading");
    return createPortal(
      <div className="fixed inset-0 z-50 flex min-h-dvh items-center justify-center bg-background">
        <div className="flex items-center gap-3 text-muted-foreground" role="status" aria-live="polite">
          <Spinner className="size-6" aria-hidden="true" />
          <span className="text-sm">{loadingLabel}</span>
        </div>
      </div>,
      portalTarget,
    );
  }

  if (sessionQuery.data) {
    const user = sessionQuery.data.user;
    const displayName = user.profile?.fullName || user.email || t("accountMenu");
    const initials = getInitials(user.profile?.fullName || user.email);

    return (
      <>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" className="rounded-full" />}>
            <Avatar className="size-8">
              <AvatarFallback>{initials || <CircleUserRound className="size-4" aria-hidden="true" />}</AvatarFallback>
            </Avatar>
            <span className="sr-only">{t("accountMenu")}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-60 space-y-2 rounded-xl border-border/70 bg-popover p-2 shadow-lg"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate px-2 py-1.5 font-medium">{displayName}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={cn("lg:hidden", homeActive && "bg-accent text-accent-foreground")}
              render={<Link href="/" aria-current={homeActive ? "page" : undefined} />}
            >
              <House aria-hidden="true" />
              {navigationT("home")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn("lg:hidden", browseActive && "bg-accent text-accent-foreground")}
              render={<Link href="/listings" aria-current={browseCurrent} />}
            >
              <House aria-hidden="true" />
              {homeT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn("lg:hidden", goodsActive && "bg-accent text-accent-foreground")}
              render={<Link href="/goods" aria-current={goodsCurrent} />}
            >
              <Package aria-hidden="true" />
              {goodsT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={cn("lg:hidden", servicesActive && "bg-accent text-accent-foreground")}
              render={<Link href="/services" aria-current={servicesCurrent} />}
            >
              <BriefcaseBusiness aria-hidden="true" />
              {servicesT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={pathname === "/dashboard" ? "bg-accent text-accent-foreground" : ""}
              render={<Link href="/dashboard" aria-current={pathname === "/dashboard" ? "page" : undefined} />}
            >
              <LayoutDashboard aria-hidden="true" />
              {t("links.dashboard")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={pathname === "/account" ? "bg-accent text-accent-foreground" : ""}
              render={<Link href="/account" aria-current={pathname === "/account" ? "page" : undefined} />}
            >
              <UserRound aria-hidden="true" />
              {t("links.account")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
              <LogOut aria-hidden="true" />
              {logoutMutation.isPending ? t("submitting") : t("links.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {logoutMutation.isError &&
          portalTarget &&
          createPortal(
            <Alert variant="destructive" className="fixed top-20 right-4 z-50 w-auto max-w-sm">
              <AlertDescription>{t("errors.signOutFailed")}</AlertDescription>
            </Alert>,
            portalTarget,
          )}
      </>
    );
  }

  return (
    <>
      <nav aria-label={t("brand")} className="hidden flex-wrap items-center justify-end gap-2 lg:flex">
        <Link
          href="/login"
          aria-current={pathname === "/login" ? "page" : undefined}
          className={buttonVariants({
            variant: "ghost",
            className: pathname === "/login" ? "bg-accent text-accent-foreground underline underline-offset-4" : "",
          })}
        >
          {t("links.login")}
        </Link>
        <Link
          href="/register"
          aria-current={pathname === "/register" ? "page" : undefined}
          className={buttonVariants({
            className: pathname === "/register" ? "underline underline-offset-4" : "",
          })}
        >
          {t("links.register")}
        </Link>
      </nav>
      <div className="lg:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon" />}>
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">{t("openMenu")}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-xl border-border/70 bg-popover p-2 shadow-lg">
            <DropdownMenuItem
              className={homeActive ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/" aria-current={homeActive ? "page" : undefined} />}
            >
              <House aria-hidden="true" />
              {navigationT("home")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={browseActive ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/listings" aria-current={browseCurrent} />}
            >
              <House aria-hidden="true" />
              {homeT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={goodsActive ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/goods" aria-current={goodsCurrent} />}
            >
              <Package aria-hidden="true" />
              {goodsT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={servicesActive ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/services" aria-current={servicesCurrent} />}
            >
              <BriefcaseBusiness aria-hidden="true" />
              {servicesT("browse")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={pathname === "/login" ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/login" aria-current={pathname === "/login" ? "page" : undefined} />}
            >
              <LogIn aria-hidden="true" />
              {t("links.login")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className={pathname === "/register" ? "bg-accent text-accent-foreground underline" : ""}
              render={<Link href="/register" aria-current={pathname === "/register" ? "page" : undefined} />}
            >
              <UserPlus aria-hidden="true" />
              {t("links.register")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
