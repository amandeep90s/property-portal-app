"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import { authApi } from "@/features/auth/lib/auth-api";

export function SessionControls() {
  const t = useTranslations("Auth");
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
      await queryClient.invalidateQueries({ queryKey: ["auth-session"] });
      router.refresh();
    },
  });

  if (sessionQuery.isPending) return null;

  if (!sessionQuery.data) {
    return (
      <nav aria-label={t("brand")} className="flex items-center gap-2">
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
    <nav aria-label={t("brand")} className="flex items-center gap-2">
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
