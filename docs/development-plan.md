# Development plan

Pending implementation work that crosses feature boundaries or does not yet
have an active feature delivery plan. Current behavior remains authoritative
until an item is implemented and validated.

## Pending

### DEV-01 — Separate public media from private listing uploads and evidence

**Status:** In progress

**Goal:** Let browsers load published property and explicitly public profile
images directly from a production media domain, without an API request solely
to obtain a signed image URL. Keep draft photos and identity evidence private.

**Planned storage boundaries:**

- `PUBLIC_MEDIA_BUCKET` contains published listing photos and seller avatars.
  Serve it through `PUBLIC_MEDIA_BASE_URL`; do not use the rate-limited
  `r2.dev` endpoint.
- `PRIVATE_LISTING_UPLOADS_BUCKET` contains draft and moderation-stage
  property photos. Continue serving them through API-authorized, short-lived
  signed URLs.
- `PRIVATE_EVIDENCE_BUCKET` contains identity and other verification
  documents. Keep access limited to the existing authorized API review flows.

**Implementation scope:**

- Replace shared storage settings with three separately configured buckets
  and bucket-scoped server-side credentials.
- Promote approved listing photos to `public-media` only when their listing
  becomes public. Use opaque immutable object keys, promote before publication
  commits, then remove the private originals after commit.
- Keep one stored copy at rest: move public photos back to private storage when
  pausing a listing or returning it to duplicate review. Renewing an expired
  listing clears its old photos so the seller must upload them again.
- Return public image URLs only from eligible public listing/profile responses;
  retain signed URLs for private seller and moderator workflows.
- Snapshot image IDs in the listing-expiry transaction and dispatch cleanup
  through the authenticated worker-to-API route. Failed cleanup and cache
  purges use the existing outbox retry path; restoration retries skip private
  objects already copied. Treat every public object as downloadable and not
  reliably revocable after access.
- Existing development storage is empty, so no legacy media migration is
  required. Keep verification evidence private from the first upload.

**Remaining DEV-01 work:**

- Turbo runtime allowlists in `apps/api/turbo.json` and
  `apps/worker/turbo.json` include the storage/cache-purge settings, worker API
  URL and shared secret for development and start tasks. Verify configured
  runtime behavior as part of the Cloudflare checks below.
- Manual development testing confirmed that publishing a listing moves its
  photos from private listing uploads to the public media bucket.
- Complete the remaining configured Cloudflare checks for bucket privacy,
  public gallery access, pause/restore, expiry cleanup, cache purges and retry
  behavior. Keep this item in progress until the checks pass.

**Acceptance:**

- Draft, rejected, under-review and otherwise unpublished listing images cannot
  be fetched from the public media domain.
- Eligible published listing images load directly from the configured public
  media domain; the browser makes no API request solely to obtain their URL.
- Private listing uploads and verification documents remain inaccessible
  without the existing authorization flow.
- Unpublish/removal behavior, object-copy failures, worker expiry and cache
  behavior are validated before production use.
- Production has no enabled `r2.dev` access for public or private buckets.

**Current baseline:** Application code now separates public media, private
listing uploads and private evidence by bucket. Successful transitions leave
published listing photos in public storage and move paused/moderation photos
back to private storage. Expiry snapshots image IDs with the status transition;
the worker invokes an authenticated API cleanup route, and failed cleanup is
retryable through the outbox. Turbo runtime env wiring is configured. Manual
publication testing passed for private-to-public photo transfer. The remaining
configured Cloudflare lifecycle checks are pending.

## Completed

No items recorded.
