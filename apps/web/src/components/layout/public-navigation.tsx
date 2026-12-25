"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { isPublicNavigationActive } from "./public-navigation-active";

export function PublicNavigation() {
  const pathname = usePathname();
  const t = useTranslations("PublicNavigation");
  const links = [
    { href: "/", label: t("home") },
    { href: "/listings", label: t("properties") },
    { href: "/goods", label: t("goods") },
    { href: "/services", label: t("services") },
    { href: "/agents-dealers", label: t("dealers") },
  ] as const;

  return (
    <nav aria-label={t("label")} className="hidden h-full items-center justify-center gap-1 lg:flex">
      {links.map(({ href, label }) => {
        const active = isPublicNavigationActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? (pathname === href ? "page" : "location") : undefined}
            className={cn(
              "whitespace-nowrap rounded-md border-b-2 border-transparent px-3 py-2.5 text-sm font-medium transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active ? "border-primary text-foreground" : "text-muted-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
