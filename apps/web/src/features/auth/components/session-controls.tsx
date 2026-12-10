"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CircleUserRound, House, LogOut, Menu, UserRound } from "lucide-react";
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
import { authApi } from "@/features/auth/lib/auth-api";
import { getInitials } from "@/lib/utils";

const subscribeToPortalTarget = () => () => {};
const getPortalTargetSnapshot = () => document.body;
const getServerPortalTargetSnapshot = () => null;

export function SessionControls() {
  const t = useTranslations("Auth");
  const homeT = useTranslations("Home");
  const portalTarget = useSyncExternalStore(
    subscribeToPortalTarget,
    getPortalTargetSnapshot,
    getServerPortalTargetSnapshot,
  );
  const router = useRouter();
  const queryClient = useQueryClient();

  const sessionQuery = useQuery({
    queryKey: ["auth-session"],
    queryFn: authApi.getSession,
    retry: false,
  });
  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      queryClient.setQueryData(["auth-session"], null);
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
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate px-2 py-1.5 font-medium">{displayName}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/" />}>
              <House aria-hidden="true" />
              {homeT("browse")}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/account" />}>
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
      <nav aria-label={t("brand")} className="hidden flex-wrap items-center justify-end gap-2 md:flex">
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          {t("links.login")}
        </Link>
        <Link href="/register" className={buttonVariants()}>
          {t("links.register")}
        </Link>
      </nav>
      <div className="md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon" />}>
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">{t("openMenu")}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem render={<Link href="/" />}>{homeT("browse")}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/login" />}>{t("links.login")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/register" />}>{t("links.register")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
