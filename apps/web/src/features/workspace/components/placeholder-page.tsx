import Link from "next/link";

export type PlaceholderResource = {
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  path: string;
  description: string;
};

export type PlaceholderAction = {
  label: string;
  href: string;
};

export function PlaceholderPage({
  eyebrow,
  title,
  description,
  resources,
  actions = [],
}: {
  eyebrow: string;
  title: string;
  description: string;
  resources: PlaceholderResource[];
  actions?: PlaceholderAction[];
}) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-5 py-8 sm:px-8 lg:py-12">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          {description}
        </p>
      </header>

      <section
        className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8"
        aria-labelledby="placeholder-heading"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex rounded-full border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              Interface scaffold
            </span>
            <h2 id="placeholder-heading" className="text-xl font-semibold">
              This workspace is ready to build
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              The service contract is available. Screen behavior, data loading, and actions will be
              added here.
            </p>
          </div>
          {actions.length > 0 ? (
            <nav className="flex flex-wrap gap-3" aria-label="Related actions">
              {actions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  {action.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="resources-heading">
        <div>
          <h2 id="resources-heading" className="text-lg font-semibold">
            Available API operations
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The endpoints this screen is intended to use.
          </p>
        </div>
        <ul className="grid gap-3 lg:grid-cols-2">
          {resources.map((resource) => (
            <li
              key={`${resource.method} ${resource.path}`}
              className="rounded-xl border bg-card p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-muted px-2 py-1 font-mono text-[11px] font-semibold text-foreground">
                  {resource.method}
                </span>
                <code className="break-all text-xs text-muted-foreground sm:text-sm">
                  {resource.path}
                </code>
              </div>
              <p className="mt-3 text-sm leading-5 text-muted-foreground">{resource.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
