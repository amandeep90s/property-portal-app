import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSelector } from "@/features/language/language-selector";

const customerLinks = [
  { href: "/dashboard", label: "Overview" },
  { href: "/listings", label: "My listings" },
  { href: "/profile", label: "Profile" },
  { href: "/verifications", label: "Verification" },
  { href: "/phone-verification", label: "Phone" },
];

const adminLinks = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/verifications", label: "Verifications" },
  { href: "/admin/catalog", label: "Catalog" },
  { href: "/admin/access", label: "Access" },
];

export function WorkspaceShell({
  children,
  admin = false,
}: {
  children: ReactNode;
  admin?: boolean;
}) {
  const links = admin ? adminLinks : customerLinks;

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href={admin ? "/admin" : "/dashboard"} className="font-semibold tracking-tight">
            Property Portal{" "}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              {admin ? "Operations" : "Workspace"}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={admin ? "/dashboard" : "/admin"}
              className="hidden text-xs text-muted-foreground underline-offset-4 hover:underline sm:inline"
            >
              {admin ? "Customer workspace" : "Admin workspace"}
            </Link>
            <LanguageSelector />
          </div>
        </div>
      </header>
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1440px] lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="border-b bg-background p-4 lg:border-b-0 lg:border-r lg:p-6">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {admin ? "Administration" : "Your account"}
          </p>
          <nav
            className="flex gap-2 overflow-x-auto lg:flex-col"
            aria-label={admin ? "Admin navigation" : "Workspace navigation"}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="shrink-0 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  );
}
