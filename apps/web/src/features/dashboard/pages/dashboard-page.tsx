import Link from "next/link";

const destinations = [
  {
    title: "My listings",
    description: "Create and manage your property drafts.",
    href: "/listings",
    tag: "Listing drafts",
  },
  {
    title: "Profile",
    description: "Set up the details associated with your account.",
    href: "/profile",
    tag: "Profiles",
  },
  {
    title: "Verification",
    description: "Review your verification status and next steps.",
    href: "/verifications",
    tag: "Verifications",
  },
];

export function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-5 py-8 sm:px-8 lg:py-12">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Customer workspace
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Your property workspace
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          A starting point for your listings, profile, and verification activity.
        </p>
      </header>
      <section className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Getting started
        </p>
        <h2 className="mt-2 text-xl font-semibold">Choose where you want to continue</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          These areas map to services already available in the API. Their interactive screens are
          being prepared.
        </p>
      </section>
      <section className="grid gap-4 md:grid-cols-3" aria-label="Workspace sections">
        {destinations.map((destination) => (
          <Link
            key={destination.href}
            href={destination.href}
            className="group rounded-xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-background"
          >
            <span className="text-xs font-medium text-primary">{destination.tag}</span>
            <h2 className="mt-3 text-lg font-semibold">{destination.title}</h2>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              {destination.description}
            </p>
            <span className="mt-5 inline-block text-sm font-medium group-hover:underline">
              Open section →
            </span>
          </Link>
        ))}
      </section>
    </div>
  );
}
