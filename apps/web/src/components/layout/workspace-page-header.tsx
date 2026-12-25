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
    <header className="flex w-full min-w-0 flex-col gap-5 border-b border-border/80 pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-2.5">
        {eyebrow && (
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">{eyebrow}</p>
        )}
        <h1 className="wrap-anywhere font-heading text-3xl leading-tight font-medium tracking-tight sm:text-4xl">
          {title}
        </h1>
        {description && <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {children && (
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">{children}</div>
      )}
    </header>
  );
}
