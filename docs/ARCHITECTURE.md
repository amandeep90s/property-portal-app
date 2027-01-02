# Architecture

This document describes the current system. Product scope is in the
[PRD](./PRD.md); detailed contracts are in [API](./API.md), [Database](./DATABASE.md)
and the feature documents.

## System overview

The application is a pnpm/Turborepo modular monolith:

```text
Browser
  └── apps/web (Next.js)
        └── apps/api (NestJS, REST /api/v1)
              └── packages/db (Prisma) ── PostgreSQL + PostGIS
                    └── apps/worker (pg-boss outbox dispatcher)

Shared packages:
  packages/contracts  — Zod request/response schemas
  packages/api-client — typed fetch client
```

The API owns authentication, authorization, validation and domain operations.
The web app calls it only from server-only feature methods and Next.js server
actions using `@repo/api-client` and shared contracts. Browser components never
receive the API origin, session tokens or secrets.

`packages/db` owns the Prisma schema, generated client, migrations, seed scripts
and database helpers. `apps/worker` dispatches committed `OutboxEvent` records
through PostgreSQL-backed pg-boss queues, expires listings and processes
saved-search alerts.

## Web application

- `apps/web/src/app` contains thin route entrypoints in `(site)` and
  `(protected)` route groups. Domain behavior lives in
  `apps/web/src/features`.
- The web app uses Tailwind CSS v4 and installed shadcn/ui `base-nova`/Base UI
  primitives. `next-themes` manages light/dark/system themes; `next-intl`
  manages Punjabi, English and Hindi copy. Visual redesign direction is in
  [Copilot instructions](../.github/copilot-instructions.md).
- Public discovery and detail pages read the API on the server through
  `@repo/api-client`. Client mutations use feature-owned server actions.
  Server Actions return typed data/errors, never raw API responses or tokens.
  Seller property and goods lists send search/sort through validated feature
  actions, return exact filtered totals, and include seller-scoped cover
  previews where listing media is available. Their shared search, sort and
  total controls are localized in English, Punjabi and Hindi. Public property
  search and saved listing summaries include the eligible cover photo URL; full galleries stay
  on the detail-page image request.
- Session cookies remain HttpOnly. The integration forwards API session cookies
  and copies refreshed or cleared cookies back to the web origin. Browser
  session refresh uses Web Locks to avoid concurrent refresh rotation.
  The admin shell reads the current session without rotating tokens on mount
  or tab visibility changes. It refreshes when access has expired or when
  activity requires extending the idle deadline. Successful regular or admin
  sign-out broadcasts a minimal same-origin `sign-out` event through
  `BroadcastChannel` (with a `localStorage` event fallback) carrying only scope
  and timestamp; other tabs cancel queries, clear React Query caches, set the
  regular `auth-session` cache to `null` and redirect protected routes to the
  matching sign-in page. `useAuthSessionQuery` keeps
  `refetchOnWindowFocus: false`, and admin sign-out remains scoped separately
  to `/admin/login`.
- Next.js Proxy applies a per-request nonce-based CSP and redirects optimistic
  protected routes to `/login` or `/admin/login`; this is only an optimistic
  route gate. The API is always authoritative for session, capability and grant
  checks. Static security headers and production HSTS are configured in
  `next.config.mjs`; `style-src` uses the request nonce while inline style
  attributes are scoped via `style-src-attr`. Verification and reset tokens stay
  in URL fragments and are read client-side.
- Account and seller pages use a shared protected sidebar and workspace
  layout. Seller navigation groups show only for `OWNER`/`DEALER` capabilities,
  provider navigation only for `SERVICE_PROVIDER`; Account and Activity links
  stay visible to every signed-in user. Administrator navigation is grant-aware. Public pages use a shared
  header/footer with Home, Properties, Goods and Services discovery.
- `API_BASE_URL` is server-only. The integration appends `/api/v1` if absent.
  The web server signs the forwarded client IP with `AUTH_PROXY_SECRET`; the API
  validates it before using the address for rate limits. Production ingress must
  overwrite `X-Forwarded-For` with one validated client IP.
- The server API client defaults to `cache: "no-store"` unless a caller provides
  an explicit cache configuration. Only stable public catalogs use the shared
  Next.js Data Cache: service categories, property types and localities for 300
  seconds, and public ticker campaigns for 30 seconds. Shared cache fetches
  require `credentials: "omit"`, strip `Cookie`/`Authorization`, and do not
  forward or sign per-request IP headers or copy Set-Cookie responses; requests
  that opt into caching without omitting credentials fail closed. Admin
  configuration and ticker server actions call `updateTag` after successful
  writes to invalidate the matching catalog tag immediately. Listings,
  services, seller profiles, detail pages and all private or account responses
  remain uncached.
- Public discovery defaults to Punjab and Pathankot. State/city choices use
  `country-state-city`; localities are product-managed and scoped to the
  selected location. Goods and service search state is URL-backed.

## API composition

`apps/api/src/app.module.ts` composes authentication, admin, profile,
verification, listing, goods, provider-service and related modules with database
infrastructure. The API uses:

- A global `/api/v1` prefix.
- A success envelope interceptor and Problem Details exception filter.
- Typed transport-neutral domain errors mapped to HTTP statuses.
- Zod validation and shared response schemas from `packages/contracts`.
- Request IDs, structured logging and sensitive-header redaction.
- Helmet, cookie parsing and credentialed CORS configured by `WEB_ORIGIN`.
  Security headers apply before Swagger UI as well; `X-Powered-By` is disabled
  and the global CSP removes broad directives (`frame-ancestors 'none'`,
  `worker-src 'none'`, `script-src-attr 'none'`). Swagger UI keeps
  `style-src 'unsafe-inline'` only for its own bundled styles, and its inline
  bootstrap script receives a per-response nonce. Docs routes are expected to
  be restricted at the deployment boundary.
- Swagger UI at `/api/v1/docs` and OpenAPI JSON at `/api/v1/docs-json`.
- Redis-backed shared rate-limit storage outside local development and tests;
  local/test runs use process-local storage. Forwarded addresses are trusted
  only from `TRUSTED_PROXIES`.

See [API](./API.md) for routes, envelopes, authentication and feature rules.

## Authentication and authorization

Regular users authenticate with email/password plus a six-digit emailed code
and HTTP-only cookie sessions using access/refresh tokens. Refresh rotation
retains a stable database session ID; access tokens are bound to the live
session, so revocation invalidates them. Database time enforces expiry: regular
sessions have 30-day idle and absolute limits; admin sessions have a 24-hour
idle limit and 30-day absolute limit. Admin and regular sign-in codes are
single-use, expire after 10 minutes and are stored as keyed hashes.
`AuthService.verifyAccessToken` validates user and session UUIDs and loads
active user status, email verification, session version, admin/other role flags
and live-session existence in one `findAccessContext` query using
`statement_timestamp()`. This check runs on every protected request, preserving
immediate revocation and database-time expiry.

Administrators use a separate email/password plus six-digit emailed-code flow.
Admin routes check active session, permission, grant expiry and location scope
inside database operations. `GET /admin/access/me` is informational only.
Sensitive reads and transitions write transactional audit records where
implemented. Admins cannot hold seller/provider capabilities.

## Background processing

Domain writes append `OutboxEvent` records in the same Prisma transaction. The
worker polls pending rows, dispatches jobs through pg-boss and requires
idempotent handlers registered in `apps/worker/src/handlers.ts`. Retries use
backoff and move exhausted jobs to a dead-letter queue. A missing handler is
treated as a failure, not silently discarded.

The worker also:

- Expires published or paused property and goods listings after their stored
  lifetime and writes audit events.
- Checks opted-in saved searches every minute and queues email digests for
  newly published, currently eligible listings.

Email delivery uses Resend when configured. Notifications omit customer contact
details and message bodies. The public contact form differs: it sends
synchronously through the API and is not stored or retried by the application.

## Property listings

Seller drafts are private to an active owner/dealer account. Draft creation and
editing do not require verified phone/identity; submission requires verified
phone, current verified identity, the seller's declaration that they own the
property or have the owner's permission to advertise it, and at least one
image. The declaration is versioned and timestamped but does not independently
verify ownership or authority. Catalog references must be active. Draft
mutations are audited without logging field values.

Listing images are decoded, resized and re-encoded as JPEG, metadata-stripped,
and stored in `PRIVATE_LISTING_UPLOADS_BUCKET` through the S3-compatible API.
Approved photos are copied to `PUBLIC_MEDIA_BUCKET` using opaque immutable
keys only after the listing is published; public listing responses expose CDN
URLs only while the listing remains eligible. Draft and moderator galleries
continue to use short-lived signed reads from private storage. Seller avatars
are normalized and stored directly in the public-media bucket because sellers
choose to display them on public profiles. `PRIVATE_EVIDENCE_BUCKET` is
reserved for identity and other verification documents and is never publicly
addressable by the application. Listing expiry snapshots image IDs with the
status change and queues public/private cleanup through the worker outbox and
an authenticated internal API route.

The buckets use separate server-side credentials and share only the configured
HTTPS R2 endpoint and `auto` region. The public bucket uses a configured
Cloudflare custom domain, immutable cache headers and explicit URL cache
purges on supported removal paths. The application does not rely on
`GetPublicAccessBlock` or bucket ACLs; configure bucket privacy and public
domain access directly in Cloudflare. R2, Cloudflare cache and PostgreSQL are
not transactional; cleanup and cache-purge failures are retried through the
outbox, with exhausted events requiring operator reconciliation. Existing
private media requires a deliberate migration before deployment.
Local R2 setup is in
[Cloudflare R2 local setup](./development/cloudflare-r2-local-setup.md).

Listing moderation requires an active `LISTING_MODERATION` grant scoped to the
listing city or globally. Approval publishes only after seller, phone,
identity, declaration (or approved legacy evidence for historical submissions)
and image prerequisites still pass. Publication sets the
configured lifetime (60–90 days, default 90) and initial availability
confirmation. Sellers can pause, confirm availability to resume, close as
sold/rented/leased, or renew an expired listing to draft for resubmission.
Public listing discovery keeps offset pagination (`page`, `pageSize`,
`hasMore`) with deterministic tie-breakers: `published_at DESC, id DESC` for
default ordering and the requested price order with `id ASC` for price sorts.
A partial `(published_at DESC, id DESC)` index supports the default ordering.

Duplicate candidates are generated on submission and material edits from
location, category, normalized text, area and image hashes. Scores prioritize
human review and never auto-reject. Matching revisions preserve historical
decisions and appeals; pending appeals block new review generation for a pair.
Confirmed duplicates require human review, and overturned appeals return the
listing to moderation rather than publication.

## Goods marketplace

Goods use a separate `GoodsListing` model, versioned category attributes,
sale/rental offers and dedicated seller, moderation, public search and enquiry
routes. The category catalog is code-defined version 1 and is not yet
administrable. Drafts are owner/dealer-scoped and audited. Submission requires
current verified phone and a complete description; publication requires scoped
human moderation and current seller eligibility.

Published or paused goods expire after 90 days and are excluded from public
reads when expired. Sellers can pause, resume after eligibility recheck,
report sold/rented, and return expired or rejected items to draft for
resubmission. Advisory duplicate suggestions compare pending goods with other
pending, published or paused goods using normalized exact or similar titles;
they never change status or block publication. Public search keeps literal
case-insensitive substring matching with escaped wildcard characters, backed by
partial `pg_trgm` GIN indexes on public goods titles and descriptions. Default
and price sorts append `id DESC` as a stable pagination tie-breaker. Goods
photos remain private in the listing-upload bucket and use short-lived signed
URLs. Sellers manage up to 12 photos on a draft; public goods search exposes a
cover photo only for eligible published listings, and the detail gallery checks
publication eligibility before returning signed photo URLs. A separate
consented phone-reveal enquiry flow is implemented.
See [Goods marketplace requirements](./features/goods-marketplace.md).

## Provider services and reviews

Providers manage service drafts, categories, service areas and submission.
Publication requires an active category, active service-area localities,
current verified identity and scoped moderation. City-scoped moderators must
cover every service-area locality; multi-city services require global scope.
Public discovery returns only published services with active providers,
categories and localities plus current identity verification. Service-area
locality containment uses a partial JSONB `jsonb_path_ops` GIN index while
retaining active-locality checks. Services use UUID detail routes.

Public service images are not supported. Service enquiries require
authentication and explicit versioned consent to share the customer's profile
name and verified contact details with the provider. Enquiries, consent, audit
events, notifications and outbox records commit transactionally. Providers read
only their own consented leads.

Reviews support `USER`, `LISTING` and `SERVICE` contexts. A matching recorded
listing or service enquiry is required; self-review is prevented and one review
per customer/target is enforced by a database constraint. New reviews start
pending, and public reads/aggregates include approved reviews only. Reports and
review moderation require scoped moderation grants; resolving a report does not
automatically change its target. Customer safety/content reports remain
follow-on scope.

## Customer activity

- **Saved listings:** Authenticated users can save, list and remove listings;
  saves are idempotent and responses omit listings no longer publicly eligible.
- **Saved searches:** Criteria reuse public listing filters and require at least
  one non-sort filter. Alerts default to `OFF`; opted-in daily/weekly digests
  are delivered by the worker for newly published public matches.
- **Viewing requests:** Customers request one to three future windows within 30
  days; sellers confirm or decline their own listing requests; customers cancel
  or complete. Requests are not reservations and expose no customer contact or
  deposit collection.
- **Listing enquiries:** Guests or signed-in customers submit name, E.164 phone,
  optional email/message, affirmative consent and separate optional marketing
  choice. The API stores the enquiry/consent transactionally before returning
  the seller's verified phone and WhatsApp link. Seller lead reads and status
  updates are owner-scoped. Per-phone limits and duplicate suppression apply.
  A separate audited, disabled-by-default admin API and UI are limited to
  global `USER_SUPPORT` and new enquiries with updated admin-access consent.
  They identify the customer and seller without returning customer contact
  details or message bodies. Production use requires the real-data gates.
- **Privacy requests:** Authenticated accounts submit `ACCESS`, `CORRECTION`,
  `DELETION`, `CONSENT_WITHDRAWAL` or `GRIEVANCE` requests and view status
  history. Admins with global `USER_SUPPORT` can update status with a reason.
  These routes track requests only and do not execute data operations.
- **Admin workspace:** Grant-aware dashboard metrics, user suspend/reactivate,
  privacy queue, verification/authority review, listing/goods/service/report/
  review/duplicate moderation, catalog configuration and phone-verification
  queue. Sensitive actions write audit records; an admin audit-log query API/UI
  is not implemented. See [API](./API.md).

- **Header advertising:** The public header reads a server-side API endpoint
  for scheduled, in-window ticker campaigns. Global Configuration admins
  create, schedule, pause, resume and cancel free localized text campaigns;
  writes are audited. Expiry is enforced by public-query eligibility, without
  a worker. Payments and advertiser self-service remain deferred.

## Verification foundations

Phone verification for MVP is admin-assisted manual verification: users submit
an Indian mobile number, a global `USER_SUPPORT` admin verifies reachability
outside the platform and approves or rejects with a reason. Automated OTP
providers are deferred.

Identity/business verification document upload and the legacy listing-authority
evidence flow use private S3-compatible storage and remain disabled by default.
Verification files use a distinct private R2 evidence bucket under the
`verification-documents/` prefix. The upload rejects
Aadhaar, validates file signatures and size, and provides short-lived reviewer
URLs. Real document processing remains gated on privacy/legal and operational
requirements. Identity approval is disabled by default and currently restricted
to development/test synthetic-data environments. Manual review is the intended
production approach before any future eKYC integration; production consent,
storage, retention and operational controls remain to be implemented and
validated before lifting that restriction.

## Development topology

Web defaults to `http://localhost:3000`; API defaults to
`http://localhost:3001`. PostgreSQL with PostGIS is required; local database
commands require loopback URLs. The API reads `apps/.env` or its process
environment; local tooling also loads the root `.env`. See the root
[README](../README.md) for setup and validation commands, and
[Launch readiness](./launch-readiness.md) for deployment constraints and open
gates.
