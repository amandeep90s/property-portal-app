"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ApiClientError } from "@repo/api-client";
import { CircleUserRound, KeyRound, LogOut, Settings, UserRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { authApi } from "@/features/auth/lib/auth-api";
import { authSessionQueryKey, useAuthSessionQuery } from "@/features/auth/lib/use-auth-session-query";
import { getInitials } from "@/lib/utils";

export function NavUser() {
  const t = useTranslations("NavUser");
  const authT = useTranslations("Auth");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { isMobile } = useSidebar();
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
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <div className="flex h-12 items-center gap-3 px-2" role="status" aria-label={t("loading")}>
            <Skeleton className="size-8 rounded-lg" />
            <Skeleton className="h-4 flex-1" />
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  if (!sessionQuery.data) {
    const needsSignIn = sessionQuery.error instanceof ApiClientError && sessionQuery.error.status === 401;
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          {sessionQuery.isError && !needsSignIn ? (
            <SidebarMenuButton onClick={() => void sessionQuery.refetch()}>{t("retry")}</SidebarMenuButton>
          ) : (
            <SidebarMenuButton render={<Link href="/login" />}>{t("signIn")}</SidebarMenuButton>
          )}
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  const user = sessionQuery.data.user;
  const displayName = user.profile?.fullName || user.email || t("account");
  const initials = getInitials(user.profile?.fullName || user.email);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
              />
            }
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg">
                {initials || <CircleUserRound className="size-4" aria-hidden="true" />}
              </AvatarFallback>
            </Avatar>
            <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{displayName}</span>
              {user.email && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
            </span>
            <span className="sr-only">{t("menuLabel")}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-64 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="grid gap-0.5 px-2 py-1.5 text-left text-sm">
                  <span className="truncate font-medium text-foreground">{displayName}</span>
                  {user.email && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/account" />}>
                <UserRound aria-hidden="true" />
                {t("myAccount")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/account/change-password" />}>
                <KeyRound aria-hidden="true" />
                {t("changePassword")}
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/account/settings" />}>
                <Settings aria-hidden="true" />
                {t("settings")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={logoutMutation.isPending} onClick={() => logoutMutation.mutate()}>
              <LogOut aria-hidden="true" />
              {logoutMutation.isPending ? t("signingOut") : t("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {logoutMutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{authT("errors.signOutFailed")}</AlertDescription>
          </Alert>
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
