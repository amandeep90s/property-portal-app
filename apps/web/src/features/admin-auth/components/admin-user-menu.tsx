"use client";

import { CircleUserRound, KeyRound, LogOutIcon, UserRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import type { SessionResponse } from "@repo/contracts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { getInitials } from "@/lib/utils";

type AdminUserMenuProps = Readonly<{
  user: SessionResponse["user"] | null;
  sidebar?: boolean;
  signingOut: boolean;
  onSignOut: () => void;
}>;

export function AdminUserMenu({ user, sidebar = false, signingOut, onSignOut }: AdminUserMenuProps) {
  const t = useTranslations("AdminAuth");
  const menuT = useTranslations("NavUser");
  const { isMobile } = useSidebar();
  const displayName = user?.profile?.fullName || user?.email || t("brand");
  const initials = getInitials(user?.profile?.fullName || user?.email);
  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          sidebar ? <SidebarMenuButton size="lg" /> : <Button variant="ghost" size="icon-lg" className="rounded-full" />
        }
      >
        <Avatar className={sidebar ? "size-8 rounded-lg" : "size-8"}>
          <AvatarFallback className={sidebar ? "rounded-lg" : undefined}>
            {initials || <CircleUserRound className="size-4" aria-hidden="true" />}
          </AvatarFallback>
        </Avatar>
        {sidebar && (
          <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{displayName}</span>
            {user?.email && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
          </span>
        )}
        <span className="sr-only">{menuT("menuLabel")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" side={sidebar && !isMobile ? "right" : "bottom"} align="end" sideOffset={4}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="grid gap-0.5 font-normal">
            <span className="truncate font-medium">{displayName}</span>
            {user?.email && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/admin/profile" />}>
            <UserRound aria-hidden="true" />
            {menuT("myAccount")}
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/admin/change-password" />}>
            <KeyRound aria-hidden="true" />
            {menuT("changePassword")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={signingOut} onClick={onSignOut}>
          <LogOutIcon aria-hidden="true" />
          {signingOut ? t("signingOut") : t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return sidebar ? (
    <SidebarMenu>
      <SidebarMenuItem>{menu}</SidebarMenuItem>
    </SidebarMenu>
  ) : (
    menu
  );
}
