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

### DEV-02 — Cross-tab sign-out synchronization without rotating refresh tokens

**Status:** Pending

**Goal:** Keep cached client auth UI state synchronized when a user signs out in
another browser tab, without re-enabling `refetchOnWindowFocus` refresh-token
rotation on `useAuthSessionQuery`.

**Scenario:**

1. A user signs in and keeps two browser tabs open (for example, Tab A on a
   protected page such as `/dashboard`, and Tab B on any route).
2. The user signs out in Tab B.
3. The user switches back to Tab A.
4. Because `useAuthSessionQuery` sets `refetchOnWindowFocus: false` (to avoid
   calling `POST /auth/refresh` on tab switches and resetting in-progress login
   OTP forms when returning from an email tab), Tab A retains its cached
   authenticated UI state until its next API request or Server Action, which
   the API still rejects with `401`.

**Implementation scope:**

- Broadcast a sign-out event across same-origin tabs when logout succeeds
  (using `BroadcastChannel` or a `localStorage` event fallback) without
  storing tokens, secrets or session identifiers in browser storage.
- Listen for the sign-out event in the client session layer to cancel pending
  queries, clear the React Query cache, set the `auth-session` query data to
  `null`, and redirect protected routes to `/login` (or keep admin sign-out
  scoped separately).
- Keep `useAuthSessionQuery` configured with `refetchOnWindowFocus: false` so
  returning from an email tab during OTP sign-in never rotates tokens or
  resets the OTP form.
- Optionally evaluate a read-only session check endpoint (no token rotation) if
  reconciliation is needed for sessions revoked outside the browser.

**Acceptance:**

- Signing out in one tab promptly clears cached auth UI state in other open
  same-origin tabs and redirects protected pages to `/login`.
- Returning to `/login` or `/register` from another tab (such as an email
  client while copying an OTP) never triggers `POST /auth/refresh` or resets
  the OTP step.
- No tokens, cookies, credentials or personal data are written to
  `BroadcastChannel` or `localStorage`.
- The API remains authoritative for session validity and revocation on every
  protected request and Server Action.

### DEV-03 — Measure and improve public discovery and authentication performance

**Status:** Pending

**Goal:** Reduce avoidable database and network work in public discovery while
preserving listing freshness, privacy boundaries and immediate session
revocation.

**Implementation scope:**

- Capture representative PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` plans for
  goods title/description search, service-area filtering, and shallow and deep
  pages before changing query behavior. Record dataset size and observed
  latency so later results are comparable.
- If goods substring scans are material, evaluate PostgreSQL full-text search
  and trigram indexes against the existing matching behavior. Choose the
  smallest schema/query change that meets the intended search behavior and
  validate index use with the same plans.
- If service-area JSON expansion is material, compare a normalized searchable
  relation with an appropriate JSONB index. Select based on the actual query
  plan and migration cost; preserve active-locality and publication checks.
- Evaluate keyset pagination for discovery routes where deep offsets are
  expensive. Keep offset pagination where numbered pages are a product
  requirement, and document the tradeoff rather than silently changing the
  response contract.
- Review the web API fetcher's `no-store` default. Cache stable public data
  such as category lists first. For listings and profiles, add short-lived
  caching only with reliable invalidation on publish, unpublish, status,
  visibility and profile changes. Keep private and account-specific responses
  uncached.
- Measure access-token verification query cost. If it is material, combine
  user and active-session checks in one query while retaining immediate
  revocation semantics and database-time expiry checks.

**Acceptance:**

- Before/after query plans and latency measurements are recorded for the
  affected discovery queries; chosen indexes are used by representative plans.
- Search results preserve documented matching, filtering, sort and
  authorization behavior.
- Pagination preserves the documented response contract and returns stable,
  correctly ordered results across page boundaries.
- Public cache entries cannot expose private or account-specific data, and
  changes that remove public eligibility do not remain visible beyond the
  documented cache invalidation/expiry window.
- Revoked sessions fail on the next protected request after any auth query
  optimization.
- Relevant API and web lint, type, unit and integration checks pass, including
  search, pagination, cache invalidation and session-revocation coverage.

## Completed

No items recorded.
