const DEFAULT_DEMO_LISTING_COUNT = 24;
const MAX_DEMO_LISTING_COUNT = 500;
const DEMO_LISTING_COUNT_MARKER = "-- DEMO_LISTING_COUNT";
const DEMO_PASSWORD_HASH_MARKER = "-- DEMO_PASSWORD_HASH";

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

export function validateDemoPassword(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    throw new Error("DEMO_ACCOUNT_PASSWORD must contain 12 to 128 characters.");
  }
  return password;
}

export function renderDemoSeedSql(template, listingCount, passwordHash) {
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

  if (template.split(DEMO_PASSWORD_HASH_MARKER).length !== 2) {
    throw new Error(
      "Demo seed SQL must contain exactly one password-hash marker.",
    );
  }
  if (!/^\$argon2id\$[a-zA-Z0-9$=,+/.-]+$/.test(passwordHash)) {
    throw new Error("Demo account password hash must be an Argon2id hash.");
  }

  return template
    .replace(
      DEMO_LISTING_COUNT_MARKER,
      `SELECT set_config('app.demo_listing_count', '${listingCount}', true);`,
    )
    .replace(
      DEMO_PASSWORD_HASH_MARKER,
      `SELECT set_config('app.demo_password_hash', '${passwordHash}', true);`,
    );
}
