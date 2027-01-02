export const publicCatalogCache = {
  serviceCategories: { tag: "public-service-categories", revalidate: 300 },
  propertyTypes: { tag: "public-property-types", revalidate: 300 },
  localities: { tag: "public-localities", revalidate: 300 },
  tickerCampaigns: { tag: "public-ticker-campaigns", revalidate: 30 },
} as const;

export function publicCatalogFetchOptions(entry: { readonly tag: string; readonly revalidate: number }) {
  return {
    credentials: "omit" as const,
    next: { revalidate: entry.revalidate, tags: [entry.tag] },
  };
}
