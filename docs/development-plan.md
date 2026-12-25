# Development plan

Pending implementation work that crosses feature boundaries or does not yet
have an active feature delivery plan. Current behavior remains authoritative
until an item is implemented and validated.

## Pending

### DEV-01 — Separate public media from private listing uploads and evidence

**Status:** Pending

**Goal:** Let browsers load published property and explicitly public profile
images directly from a production media domain, without an API request solely
to obtain a signed image URL. Keep draft photos and identity evidence private.

**Planned storage boundaries:**

- `public-media` contains only published listing photos and profile/avatar
  images that users have chosen to make public. Serve it through a production
  Cloudflare custom domain; do not use the rate-limited `r2.dev` endpoint in
  production.
- `private-listing-uploads` contains draft and moderation-stage property
  photos. Continue serving them through API-authorized, short-lived signed
  URLs.
- `private-evidence` contains identity and other verification documents. Keep
  access limited to the existing authorized API review flows.

**Implementation scope:**

- Replace the current shared `OBJECT_STORAGE_BUCKET` configuration with
  separately configured buckets and scoped server-side credentials.
- Promote approved listing photos to `public-media` only when their listing
  becomes public. Handle copy failure, publication rollback, cleanup and
  reconciliation without exposing an unpublished object.
- Return public image URLs only from eligible public listing/profile responses;
  retain signed URLs for private seller and moderator workflows.
- Define immutable/versioned public object keys and a cache-purge process for
  removed or unpublished media. Treat every public object as downloadable and
  not reliably revocable after access.
- Migrate existing private objects deliberately, preserving listing-image
  ownership/order and keeping verification evidence private.

**Acceptance:**

- Draft, rejected, under-review and otherwise unpublished listing images cannot
  be fetched from the public media domain.
- Eligible published listing images load directly from the configured public
  media domain; the browser makes no API request solely to obtain their URL.
- Private listing uploads and verification documents remain inaccessible
  without the existing authorization flow.
- Unpublish/removal behavior, object-copy failures and cache behavior are
  documented and validated before production use.
- Production has no enabled `r2.dev` access for public or private buckets.

**Current baseline:** One private R2 bucket stores listing images and
verification documents under separate prefixes. Listing images use short-lived
signed URLs. Keep this path until the public-media implementation is complete.

## Completed

No items recorded.
