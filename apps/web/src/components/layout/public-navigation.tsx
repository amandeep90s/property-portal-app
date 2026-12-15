"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { isPublicNavigationActive } from "./public-navigation-active";

export function PublicNavigation() {
  const pathname = usePathname();
  const homeT = useTranslations("Home");
  const goodsT = useTranslations("GoodsPublic");
  const servicesT = useTranslations("Services");
  const links = [
    { href: "/", label: homeT("browse") },
    { href: "/goods", label: goodsT("browse") },
    { href: "/services", label: servicesT("browse") },
  ] as const;

  return (
    <nav aria-label={homeT("browse")} className="hidden lg:block">
      {links.map(({ href, label }) => {
        const active = isPublicNavigationActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? (pathname === href ? "page" : "location") : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
              active ? "bg-accent text-primary" : "text-muted-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
