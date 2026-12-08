const DEFAULT_DEMO_LISTING_COUNT = 24;
const MAX_DEMO_LISTING_COUNT = 500;
const DEMO_LISTING_COUNT_MARKER = "-- DEMO_LISTING_COUNT";

export function parseDemoListingCount(value) {
  if (value === undefined) return DEFAULT_DEMO_LISTING_COUNT;

  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) {
    throw new Error(
      "DEMO_LISTING_COUNT must be a whole number between 1 and 500.",
    );
  }

  const count = Number(normalized);
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > MAX_DEMO_LISTING_COUNT
  ) {
    throw new Error(
      "DEMO_LISTING_COUNT must be a whole number between 1 and 500.",
    );
  }

  return count;
}

export function renderDemoSeedSql(template, listingCount) {
  if (
    !Number.isSafeInteger(listingCount) ||
    listingCount < 1 ||
    listingCount > MAX_DEMO_LISTING_COUNT
  ) {
    throw new Error(
      "Demo listing count must be a whole number between 1 and 500.",
    );
  }
  if (template.split(DEMO_LISTING_COUNT_MARKER).length !== 2) {
    throw new Error(
      "Demo seed SQL must contain exactly one listing-count marker.",
    );
  }

  return template.replace(
    DEMO_LISTING_COUNT_MARKER,
    `SELECT set_config('app.demo_listing_count', '${listingCount}', true);`,
  );
}
