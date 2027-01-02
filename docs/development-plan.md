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

### DEV-02 — Cross-tab sign-out synchronization without rotating refresh tokens

**Status:** Completed

**Outcome:** Regular and admin sign-out now broadcast a minimal
`{ type: "sign-out", scope, timestamp }` event on a scope-specific
`BroadcastChannel` (`property-portal:auth-sync:user` or `...:admin`), with a
`localStorage` `storage`-event fallback when `BroadcastChannel` is unavailable.
No tokens, cookies, credentials, session identifiers or personal data are
written to either channel. On success the signing-out tab cancels pending
queries, clears the React Query cache, sets `auth-session` to `null` for regular
sign-out and redirects to `/login`; admin sign-out is scoped separately to
`/admin/login`. `AuthSignOutListener` and `AdminShell` apply the same cache
cleanup on receiving an event, redirect only from protected routes, and share
protected-route predicates with the Next.js Proxy. `useAuthSessionQuery` keeps
`refetchOnWindowFocus: false` so returning from another tab never rotates
refresh tokens or resets OTP state. The API remains authoritative for session
validity and revocation on every protected request and Server Action.

### DEV-03 — Measure and improve public discovery and authentication performance

**Status:** Completed

**Outcome:** Public discovery keeps its documented offset pagination contract
(`page`, `pageSize`, `hasMore`) and adds deterministic database tie-breakers:
goods use the requested sort expression followed by `id DESC`; services use
`created_at DESC, id DESC`; listings use `published_at DESC, id DESC` (or the
requested price sort with `id ASC`). PostgreSQL now has a partial `pg_trgm` GIN
index for goods title/description search, partial ordering indexes for public
goods and listing discovery, and a partial `jsonb_path_ops` GIN index for
service-area locality containment. Goods keyword matching remains a literal,
case-insensitive substring (`ILIKE` with `%`, `_` and `\` escaped) rather than
changing to full-text token matching. Service locality filters still require an
active requested locality and an active locality in the service area.

The web server API client keeps `cache: "no-store"` as its default only when a
caller provides no explicit cache configuration. Stable public catalogs
(service categories, property types and localities) are cached in the Next.js
Data Cache for 300 seconds; public ticker campaigns are cached for 30 seconds.
Shared cache requests must set `credentials: "omit"` and remove
`Cookie`/`Authorization`, and skip trusted per-request IP headers and cookie
copying; otherwise the client fails closed. Admin configuration and
ticker-campaign server actions call `updateTag` after successful writes to
invalidate the corresponding catalog tag immediately. Listings, services,
seller profiles, details and all private/account responses remain uncached.

Access-token verification now performs one `findAccessContext` query that
combines active user status, email verification, session version, role flags
and active-session existence using database `statement_timestamp()` expiry
checks. `AuthService.verifyAccessToken` validates user and session UUIDs and
still runs the check on every protected request, so revoked or expired sessions
fail immediately.

**PostgreSQL measurements:** Disposable local database seeded with approximately
50,000 listings, 20,000 goods, 10,000 services, 5,000 sessions and 1,000
localities; timings are `EXPLAIN (ANALYZE, BUFFERS)` execution times after
`VACUUM (ANALYZE)`, and auth timings are 200-operation averages. These are
single-run local measurements rather than production latency guarantees.

| Query                                    | Before             | After       | Representative chosen plan                                                                                    |
| ---------------------------------------- | ------------------ | ----------- | ------------------------------------------------------------------------------------------------------------- |
| Goods keyword search                     | 18.833 ms          | 0.591 ms    | Partial goods ordering index for newest results with search filter                                            |
| Goods keyword deep page                  | 8.222 ms           | 5.941 ms    | Bitmap Index Scans on `goods_listings_public_title_trgm_idx` and `goods_listings_public_description_trgm_idx` |
| Goods deep page (offset 9980)            | 4.936 ms           | 6.931 ms    | Seq Scan for deep offset; no regression accepted because offset/contract retained                             |
| Goods rare keyword                       | ~11–15 ms Seq Scan | 0.177 ms    | Bitmap Index Scan on `goods_listings_public_title_trgm_idx` after `VACUUM (ANALYZE)`                          |
| Services locality filter                 | 68.062 ms          | 1.706 ms    | Bitmap Index Scan on `services_public_service_area_gin_idx` with active-locality checks                       |
| Services deep page (offset 4980)         | 13.790 ms          | 13.777 ms   | Seq Scan; omitted a `created_at` order index because the planner did not use it                               |
| Listings shallow page (page 1)           | 13.931 ms          | 0.041 ms    | Index Scan on `listings_public_published_order_idx`                                                           |
| Listings deep page (offset 9980)         | 13.924 ms          | 3.036 ms    | Index Scan on `listings_public_published_order_idx`                                                           |
| Auth access verification (3 queries → 1) | 0.343 ms/op        | 0.227 ms/op | Indexed user/session lookup with role/session subplans and database-time expiry                               |

**Pagination decision:** Keyset pagination was evaluated but not adopted because
public discovery responses and numbered UI pages depend on `page`/`pageSize`
and `hasMore`; switching would be a contract change. With stable tie-breakers
and the partial ordering indexes, deep offsets remain acceptable at the
measured sizes. Revisit keyset/cursor pagination only with an explicit API
contract change if production cardinality or deep-page latency warrants it.

**Verification:** Focused API integration coverage exercises literal
search/wildcard escaping, service-area locality filtering and active-locality
filtering, stable goods/services/listing pagination ordering, and
session rotation/expiry/revocation against the database. Web cache
configuration and invalidation are covered by source, lint and type checks;
the web package has no unit-test runner. The full API suite has unrelated
pre-existing failures outside these features; see the final implementation note
in [API testing](./API.md#testing).
