import type { ReactNode } from "react";

export function WorkspacePageHeader({
  title,
  description,
  eyebrow,
  children,
}: {
  title: string;
  description?: string;
  eyebrow?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="w-full min-w-0 space-y-5 border-b border-border pb-7">
      <div className="min-w-0 space-y-3">
        {eyebrow && (
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere sm:text-4xl">{title}</h1>
        {description && <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {children}
    </header>
  );
}
