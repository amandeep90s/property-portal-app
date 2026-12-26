import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export type SellerSectionNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export function SellerSectionNav({
  label,
  items,
  activeKey,
}: {
  label: string;
  items: Array<SellerSectionNavItem & { key: string }>;
  activeKey: string;
}) {
  return (
    <nav
      aria-label={label}
      className="w-full min-w-0 overflow-x-auto border-b border-border/80 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ul className="flex w-max min-w-full gap-1.5">
        {items.map(({ href, icon: Icon, key, label: itemLabel }) => {
          const active = key === activeKey;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-md border-b-2 border-primary px-3 text-sm font-medium text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    : "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-md border-b-2 border-transparent px-3 text-sm text-muted-foreground outline-none transition-colors hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{itemLabel}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
