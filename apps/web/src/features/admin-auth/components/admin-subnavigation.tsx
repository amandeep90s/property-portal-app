import Link from "next/link";

type AdminSubnavigationItem = {
  href: string;
  label: string;
};

export function AdminSubnavigation({
  items,
  activeHref,
  label,
}: Readonly<{
  items: AdminSubnavigationItem[];
  activeHref: string;
  label: string;
}>) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2 border-b border-border pb-3">
      {items.map((item) => {
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
