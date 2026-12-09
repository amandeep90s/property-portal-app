"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Menu } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { authApi } from "@/features/auth/lib/auth-api";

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
      queryClient.setQueryData(["auth-session"], null);
      queryClient.removeQueries({ queryKey: ["saved-listings"] });
      queryClient.removeQueries({ queryKey: ["saved-searches"] });
      queryClient.removeQueries({ queryKey: ["privacy-requests"] });
      await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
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

  const isSignedIn = Boolean(sessionQuery.data);
  return (
    <>
      <nav aria-label={t("brand")} className="hidden flex-wrap items-center justify-end gap-2 md:flex">
        {isSignedIn ? (
          <>
            <Link href="/account" className={buttonVariants({ variant: "ghost" })}>
              {t("links.account")}
            </Link>
            <Button
              type="button"
              variant="outline"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              {logoutMutation.isPending ? t("submitting") : t("links.logout")}
            </Button>
          </>
        ) : (
          <>
            <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
              {t("links.login")}
            </Link>
            <Link href="/register" className={buttonVariants()}>
              {t("links.register")}
            </Link>
          </>
        )}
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
            {isSignedIn ? (
              <>
                <DropdownMenuItem render={<Link href="/account" />}>{t("links.account")}</DropdownMenuItem>
                <DropdownMenuItem disabled={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
                  {logoutMutation.isPending ? t("submitting") : t("links.logout")}
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuItem render={<Link href="/login" />}>{t("links.login")}</DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/register" />}>{t("links.register")}</DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
