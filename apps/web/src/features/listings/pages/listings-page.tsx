import { PlaceholderPage } from "@/features/workspace/components/placeholder-page";

export function ListingsPage() {
  return (
    <PlaceholderPage
      eyebrow="Customer workspace / Listings"
      title="My listings"
      description="A home for your property drafts and listing details."
      actions={[{ label: "Start a listing", href: "/listings/new" }]}
      resources={[
        {
          method: "GET",
          path: "/api/v1/listings/drafts",
          description: "List the signed-in user's listing drafts.",
        },
        {
          method: "POST",
          path: "/api/v1/listings/drafts",
          description: "Create a listing draft using the property catalog.",
        },
        {
          method: "GET",
          path: "/api/v1/property-types",
          description: "Load available property types for a listing.",
        },
        {
          method: "GET",
          path: "/api/v1/localities",
          description: "Load available localities for a listing.",
        },
      ]}
    />
  );
}

export function NewListingPage() {
  return (
    <PlaceholderPage
      eyebrow="Customer workspace / Listings"
      title="Create a listing"
      description="A guided draft flow for entering a property's location, type, purpose, area, and price."
      actions={[{ label: "Back to my listings", href: "/listings" }]}
      resources={[
        {
          method: "GET",
          path: "/api/v1/property-types",
          description: "Load property types, optionally filtered by listing purpose.",
        },
        {
          method: "GET",
          path: "/api/v1/localities",
          description: "Load localities for the selected country, state, and city.",
        },
        {
          method: "POST",
          path: "/api/v1/listings/drafts",
          description: "Save the initial listing draft.",
        },
        {
          method: "PATCH",
          path: "/api/v1/listings/drafts/:id/details",
          description: "Save additional private listing details.",
        },
      ]}
    />
  );
}
