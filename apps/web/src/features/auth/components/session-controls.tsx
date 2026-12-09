"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authApi } from "@/features/auth/lib/auth-api";

const subscribeToPortalTarget = () => () => {};
const getPortalTargetSnapshot = () => document.body;
const getServerPortalTargetSnapshot = () => null;

export function SessionControls() {
  const t = useTranslations("Auth");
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

  if (!sessionQuery.data) {
    return (
      <nav aria-label={t("brand")} className="flex flex-wrap items-center justify-end gap-2">
        <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
          {t("links.login")}
        </Link>
        <Link href="/register" className={buttonVariants()}>
          {t("links.register")}
        </Link>
      </nav>
    );
  }

  return (
    <nav aria-label={t("brand")} className="flex flex-wrap items-center justify-end gap-2">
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
    </nav>
  );
}
