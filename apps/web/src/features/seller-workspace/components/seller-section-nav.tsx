import Link from "next/link";
import type { LucideIcon } from "lucide-react";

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
    <nav aria-label={label} className="w-full min-w-0 pb-1">
      <ul className="flex flex-wrap gap-2">
        {items.map(({ href, icon: Icon, key, label: itemLabel }) => {
          const active = key === activeKey;
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    : "inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:border-primary/40 hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
