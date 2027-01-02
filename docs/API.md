# API

The NestJS API is versioned under `/api/v1`. Exact schemas are published in the
running OpenAPI document:

- Swagger UI: `http://localhost:3001/api/v1/docs` (development/test only)
- OpenAPI JSON: `http://localhost:3001/api/v1/docs-json` (development/test only)

Shared request/response contracts live in `packages/contracts`;
`packages/api-client` is the typed client. Swagger/OpenAPI routes are disabled
in production. Restrict API ingress at the deployment boundary. Product scope is in
[feature documents](./README.md); web status is in the
[Web UI plan](./web-ui-plan.md).

## Response conventions

Successful responses with a body use:

```json
{
  "data": { "message": "Signed out" },
  "meta": { "requestId": "01953d32-62b9-7a52-97df-d76a72b6c0d2" }
}
```

`data` contains the endpoint payload, including pagination. `meta.requestId`
matches the `X-Request-Id` header and request logs. HTTP status remains
authoritative; `HEAD` and `204` responses are bodyless.

Errors use `application/problem+json`:

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Validation failed",
  "instance": "/api/v1/listings/drafts",
  "requestId": "5c226e25-160e-43e4-943b-755ed4844373",
  "errors": [{ "path": "price", "message": "Expected a positive integer" }]
}
```

`detail` is safe for display. Unexpected errors use a generic message without
exposing stack traces. `errors` holds field-level issues; an empty path applies
to the whole request. Clients branch on HTTP status or documented codes and use
`detail` for messages.

## Typed API client

`@repo/api-client` accepts a base URL, path and Zod schema. It validates the
success envelope, returns typed `data` and throws `ApiClientError` with status,
Problem Details and request ID on failure. Use `requestNoContent` for `204`
responses.

Use the client only from server-side web feature methods or server actions.
The integration reads server-only `API_BASE_URL`, appends `/api/v1` when
needed, forwards only HttpOnly session cookies and copies refreshed/cleared
cookies back. Browser code must not construct API URLs or hold API tokens.

The web integration defaults to `cache: "no-store"` unless a caller explicitly
configures caching. Only stable public catalog responses are cached in the
shared Next.js Data Cache: service categories, property types and localities
for 300 seconds and public ticker campaigns for 30 seconds, each with a cache
tag. Shared cache requests require `credentials: "omit"` and strip `Cookie` and
`Authorization`; they do not send per-request trusted IP headers or copy
Set-Cookie headers, and opt-in cache requests without omitted credentials fail
closed. Successful admin catalog/ticker writes call `updateTag` for the
corresponding tag so removals/deactivations invalidate immediately; otherwise
entries expire within their documented TTL. Listings, services, seller profiles,
details and private/account responses are not cached. Cross-tab sign-out
notifications use scope-specific `BroadcastChannel` or `localStorage` events
containing only `{ type: "sign-out", scope, timestamp }`; no session data is
stored.

## Authentication and sessions

- **Regular auth:** `POST /auth/register`, `/auth/verify-email`,
  `/auth/verify-email/resend`, `/auth/login/code`, `/auth/login`, `/auth/refresh`,
  `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password` and
  `/auth/change-password`.
- **Password rules:** New passwords are 8–128 characters and require an ASCII
  uppercase letter, lowercase letter, digit and punctuation symbol. Existing
  passwords remain valid for sign-in.
- **Sessions:** Access/refresh credentials use HttpOnly cookies. Refresh rotation
  retains a live database session ID; access tokens are bound to that session.
  Regular sessions have 30-day idle and absolute limits. Revocation invalidates
  access and refresh credentials. Every protected request verifies active user
  status, session version, roles and live-session existence in one database
  query using database `statement_timestamp()` expiry checks, so revoked or
  expired credentials fail on the next request.
- **Regular sign-in:** `/auth/login/code` verifies the email and password and
  sends a six-digit code; `/auth/login` requires that code as well as the same
  credentials before creating a session. Codes expire after 10 minutes, are
  stored hashed, are single-use, and are invalidated by account or role changes.
- **Emails:** Verification and password-reset links place one-time tokens in the
  URL fragment (`#token=...`) so they are not sent to servers, proxies or
  referrers. The web app reads the fragment client-side.
- `POST /auth/change-password` requires a regular session, verifies the current
  password, preserves the current session, revokes other sessions and
  invalidates reset links. Admins are rejected by this route.
- **Admin auth:** `POST /auth/admin/login/code`, `POST /auth/admin/login` and
  `POST /auth/admin/refresh`. Admin login is separate from regular login,
  requires password plus a six-digit emailed code, and uses 24-hour idle /
  30-day absolute sessions. Password-only login and regular refresh cannot be
  used for admin sessions.
- `GET /auth/admin/session` returns the current administrator's session user
  with `no-store` caching. It requires a valid admin access token and does not
  rotate credentials or extend the idle deadline.
- `GET /admin/access/me` returns current grants but is informational. Every
  admin operation checks active session, permission, expiry and location scope
  in the database operation. City grants do not authorize global-only actions;
  admins cannot hold seller/provider capabilities.
- Rate limits are per-IP per-process locally; non-local environments require
  shared Redis storage. `TRUSTED_PROXIES` controls accepted forwarding headers.
- `WEB_ORIGIN` configures credentialed CORS.

## Profiles and phone verification

- Profiles: `GET /profiles?page=&pageSize=` lists active public dealer profiles;
  `GET /profiles/:username/listings?page=&pageSize=` lists only that profile's
  currently eligible public properties and returns an exact `totalCount`;
  `GET /profiles/me`, `GET /profiles/:username`, `PUT`/`PATCH
/profiles/me`, `POST`/`DELETE /profiles/me/capabilities`. Public profile
  responses expose only public profile fields, not contact details, storage
  keys or verification evidence. Profile and dealer directory responses
  include `fullyVerified` only for active accounts with a currently verified
  phone and a current, unexpired identity check; no phone or document details
  are returned. Seller inventory uses the same published, undeleted,
  unexpired listing and active-seller eligibility as public listing discovery.
- `GET` / `POST` / `DELETE /profiles/me/avatar` reads, uploads or removes
  the signed-in owner/dealer's avatar. Upload accepts one multipart `file`
  in JPEG, PNG or WebP format up to 1 MB (1,000,000 bytes). The API strips metadata and stores
  a resized JPEG in the public-media bucket. Responses contain its HTTPS CDN
  URL or null. `GET /profiles/:username/avatar` returns a CDN URL for an
  active seller's public avatar, or null. Public avatar files are downloadable
  and cannot be reliably revoked after access.
- Capabilities are `OWNER`, `DEALER` and `SERVICE_PROVIDER`. Removal is audited
  and rejected while it would strand active or in-review seller/provider
  content (pending/under-review/published/paused listings, or pending/published
  services).
- **Manual phone verification (MVP):**
  `POST /phone-verification/submit`, `GET /phone-verification/status`,
  `GET /phone-verification/history`, `POST /phone-verification/cancel`;
  admin review at `GET /admin/phone-verifications`,
  `GET /admin/phone-verifications/:id`,
  `POST /admin/phone-verifications/:id/approve` and `/reject`.
  Numbers normalize to `+91XXXXXXXXXX`; a pending request is unique per user
  and per normalized phone. Approval is transactional and rejects numbers
  already verified by another account; rejection requires a reason. Admin
  routes require global `USER_SUPPORT`, exclude self-review and audit reads and
  decisions. Automated `FIREBASE`/`WHATSAPP` OTP is deferred.

## Verification and privacy requests

- `GET /verifications/requirements` returns the account-type verification
  requirement matrix. Requirements remain separate dimensions: identity,
  business, ownership, listing authority and professional credentials.
- Private R2 document flow (disabled unless explicitly enabled in
  `development`/`test`): `POST /verifications/drafts`,
  `POST /verifications/:id/documents`, `POST /verifications/:id/submit`,
  `GET /verifications/me`. A draft is unique per account/type among active
  records. Submissions require verified email, verified phone, a matching
  current document and a recognized location, and record an immutable location
  snapshot. Aadhaar is rejected; uploads are limited to 5 MiB and checked by
  file signature. Objects use a separate `verification-documents/` prefix in
  the configured private R2 bucket; the API returns no public object URL.
  Identity approval is disabled by default (`503`).
- Admin verification routes: `GET /admin/verifications`,
  `POST /admin/verifications/:id/start-review`, `/reject` and `/approve`;
  `GET /admin/verifications/:id/documents`;
  `POST /admin/verifications/:id/documents/:documentId/access`. They require
  `SELLER_VERIFICATION` scoped to the submission location; document URLs expire
  in 60 seconds. Identity approval additionally requires
  `IDENTITY_APPROVAL_ENABLED=true`, `VERIFICATION_DOCUMENTS_ENABLED=true`, and
  `NODE_ENV=development` or `test`; it requires a current matching document
  whose access was requested by the reviewer, verified phone, active account
  and an under-review submission. Approvals have no automatic expiry.
  Requesting access is not proof that the reviewer inspected the document.
  Production approval remains disabled. R2 bucket privacy and scoped object
  access are required; see the `PRIVATE_EVIDENCE_*` settings in `.env.example`
  and the R2 setup guide.
- Privacy requests: `POST /privacy-requests`, `GET /privacy-requests/me`,
  `GET /admin/privacy-requests`, `PATCH /admin/privacy-requests/:id`.
  Request types are `ACCESS`, `CORRECTION`, `DELETION`, `CONSENT_WITHDRAWAL`
  and `GRIEVANCE`. Creation accepts optional `details` up to 2,000 characters;
  details are visible only to the account owner and global `USER_SUPPORT` admins
  and are not copied into audit metadata. Admin routes require global
  `USER_SUPPORT`; status changes require a reason that is audited and returned
  to the account owner as the latest status reason. These routes track requests
  only and do not execute data operations.

## Listings

- **Public catalogs:** `GET /property-types` and `GET /localities` return
  active records with pagination. Localities require a recognized
  `countryCode`/`stateCode`/`cityName` and include configured aliases.
- **Seller drafts:** `POST/GET /listings/drafts`, `GET/PATCH/DELETE
/listings/drafts/:id`, `GET/PATCH /listings/drafts/:id/details`. Requires an
  active, email-verified OWNER/DEALER account; drafts are owner-scoped, soft
  deleted and `no-store`. Money and area values use decimal strings; price
  `null` means price on request while `"0"` is explicit zero. Drafts may be
  incomplete; response/read rules reject unknown fields and invalid ranges.
- **Listing images:** `POST/GET /listings/drafts/:id/images`,
  `DELETE /listings/drafts/:id/images/:imageId`,
  `POST /listings/drafts/:id/images/:imageId/cover`,
  `GET /listings/:slug/images`, `GET /admin/listings/:id/images`. Max 20
  images, 5 MiB each, JPEG/PNG/WebP. Images are re-encoded to JPEG, metadata
  stripped and bounded to 2048 px per side, then stored under a server-generated
  `listing-images/` key in a private Cloudflare R2 bucket using its
  S3-compatible API. Requires `LISTING_IMAGES_ENABLED=true`,
  `PRIVATE_LISTING_UPLOADS_BUCKET`,
  `PRIVATE_LISTING_UPLOADS_ACCESS_KEY_ID` and
  `PRIVATE_LISTING_UPLOADS_SECRET_ACCESS_KEY`, plus the shared `R2_REGION=auto`
  and HTTPS `R2_ENDPOINT`. Draft and moderator gallery URLs are 60-second
  signed GET URLs. Eligible public listing gallery responses contain
  `PUBLIC_MEDIA_BASE_URL` CDN URLs with no expiry; approved images are
  copied to `PUBLIC_MEDIA_BUCKET` for publication, then removed from private
  storage after the database commit. Pausing or returning a published listing
  to duplicate review moves images back to private storage before purging the
  public copies; renewing an expired listing clears old images and requires
  fresh uploads. Public media uses separate `PUBLIC_MEDIA_ACCESS_KEY_ID` and
  `PUBLIC_MEDIA_SECRET_ACCESS_KEY` credentials. Seller avatars also live in
  this public bucket. `PRIVATE_EVIDENCE_BUCKET`,
  `PRIVATE_EVIDENCE_ACCESS_KEY_ID` and
  `PRIVATE_EVIDENCE_SECRET_ACCESS_KEY` isolate verification documents.
  Public property search, seller inventory and saved-listing summaries include
  the eligible cover photo CDN URL when one exists. Full galleries continue to
  use `GET /listings/:slug/images`.
  Cloudflare cache purges require `PUBLIC_MEDIA_CLOUDFLARE_ZONE_ID` and
  `PUBLIC_MEDIA_CLOUDFLARE_API_TOKEN`. Keep `r2.dev` disabled; configure the
  custom domain and bucket boundaries in Cloudflare. R2 does not support
  public-access-block status checks, so configuration is enforced operationally
  and the application never falls back from private storage to public storage.
- **Legacy listing authority evidence:** `POST /listings/drafts/:id/authority`,
  `GET /seller/listing-authorizations`; admin queue/review under
  `/admin/listing-authorizations`. Synthetic-data-only; requires
  `VERIFICATION_DOCUMENTS_ENABLED` and verified phone/identity. Evidence types
  are restricted by role; Aadhaar is rejected. Admin routes require
  `LISTING_MODERATION` scoped to the listing city or global. This synthetic
  evidence workflow is retained for existing records and is not required for
  new listing submissions.
- **Submission:** `POST /listings/drafts/:id/submit` accepts
  `{ "authorityAttested": true }` and requires verified phone, current
  verified identity, the seller's declaration that they own the property or
  have the owner's permission to advertise it, at least one image, description
  (20+ chars), price, area/unit/basis and locality. The API records the
  declaration timestamp and notice version and includes it in the submission
  audit event. Success moves `DRAFT` → `PENDING_REVIEW` transactionally.
  Declaration is not independent verification of ownership or authority.
- **Seller lifecycle:** `GET /listings/seller/mine` (optional
  `group=DRAFTS|IN_REVIEW|ACTIVE|APPEALS`, `q`,
  `sort=UPDATED_DESC|UPDATED_ASC|TITLE_ASC|TITLE_DESC`); `q` matches title,
  slug/reference, city or locality name within the selected group. The response
  returns an exact group/search total and owner-scoped cover previews
  (published public media URLs, otherwise short-lived signed URLs).
  `POST /listings/:id/pause`,
  `/confirm-availability`, `/renew`, `/mark-sold`, `/mark-rented` and
  `/mark-leased`. Sellers can pause published listings, resume after
  availability reconfirmation, close eligible listings by purpose, and renew
  expired listings back to `DRAFT` for resubmission. Admin approval sets the
  expiry/availability timestamps. `LISTING_LIFETIME_DAYS` accepts 60–90
  (default 90); the worker expires listings and skips deleted/inactive records.
- **Admin moderation:** `GET /admin/listings`,
  `GET /admin/listings/:id`, `POST /admin/listings/:id/start-review`,
  `/approve` and `/reject`. Requires `LISTING_MODERATION` in the listing city
  or global; self/out-of-scope records are excluded. Approval rechecks phone,
  identity, seller declaration (or approved legacy evidence for historical
  submissions) and image prerequisites. Rejection requires a reason and
  is audited. Review reads/decisions are audited.
  Queue and review responses return `submittedAt: null` when a historical or
  synthetic listing has no submission audit event. Such listings remain visible
  to authorized moderators; publication requirements still apply.
- **Duplicate review:** `POST /listings/:id/duplicate-reports` accepts an
  optional description (up to 2,000 chars) for eligible published listings and
  rejects the owner; reports are recorded with audit. On submission, candidate
  pairs are generated from location/category/purpose, normalized text, area and
  image hashes; scores never auto-reject. Admin routes:
  `GET /admin/listing-duplicate-candidates`,
  `GET /admin/listing-duplicate-candidates/:id/comparison`,
  `GET /admin/listing-duplicate-candidates/:id/images`,
  `POST .../start-review`, `POST .../resolve`;
  `GET /admin/listing-duplicate-appeals`,
  `POST /admin/listing-duplicate-appeals/:id/resolve`.
  Seller routes: `GET /seller/listing-duplicate-decisions`,
  `GET /seller/listing-duplicate-appeals`,
  `POST /listings/:id/duplicate-appeals`. Resolution decisions include
  `DUPLICATE`, `NOT_DUPLICATE` and `AUTHORIZED_CO_LISTING` with reasons.
  Overturned appeals return listings to moderation, never auto-publication.
  Pending appeals block new review generation for the pair.
- **Public discovery:** `GET /listings` and `GET /listings/:slug`. Supports
  purpose, property type, country/state/city/locality, bedrooms, price range,
  area range and sorting. Only currently published, unexpired, non-deleted
  listings from active sellers appear. Public responses keep offset pagination
  (`page`, `pageSize`, `hasMore`) and stable ordering with `published_at DESC,
id DESC` by default and `id ASC` as the tie-breaker for price sorts. Public
  responses omit contact details, exact addresses, coordinates, evidence,
  verification statuses and storage keys; the nullable public seller reference
  contains only username and display name.
- **Saved listings/search:** `GET/POST /saved-listings`,
  `DELETE /saved-listings/:listingId`; `GET/POST /saved-searches`,
  `PATCH/DELETE /saved-searches/:id`. Saves are idempotent and omit listings no
  longer public. Saved-search criteria reuse public listing filters and require
  at least one non-sort field; `alertFrequency` is `OFF|DAILY|WEEKLY` (default
  `OFF`). The worker sends up to 10 newly published public matches per digest.
- **Viewing requests:** `POST /listings/:id/viewing-requests`,
  `GET /viewing-requests/me`, `GET /seller/viewing-requests`,
  `PATCH /seller/viewing-requests/:id`,
  `PATCH /viewing-requests/:id/status`. Customers submit 1–3 future intervals
  ending within 30 days. Sellers confirm/decline; customers cancel requested or
  confirmed requests or mark confirmed ones completed. Requests are not
  reservations; API responses omit customer contact details and notifications
  omit contact details and time windows.
- **Listing enquiries:** `POST /listings/:slug/enquiries`,
  `GET /seller/enquiries`, `PATCH /seller/enquiries/:id/status`, and
  `GET /admin/enquiries`. Admin reads require global `USER_SUPPORT` and return
  only new enquiries recorded with the updated admin-access consent; older
  enquiries are excluded. Admin reads are disabled by default and require
  `ADMIN_ENQUIRIES_ENABLED=true`. Production enablement requires the existing
  legal/privacy and operational gates. The response identifies the customer,
  seller, listing and status without customer phone, email or message body;
  seller roles are current roles. Reads are audited without contact or message data.
  Submission requires
  customer name, E.164 phone, affirmative consent and consent-notice version;
  email/message are optional and marketing opt-in is separate. The API stores
  the enquiry/consent transactionally before returning the active seller's
  verified phone and WhatsApp link. Enquiries require a currently published,
  unexpired listing and are blocked for the listing owner. Rate limits: 5 per
  IP/minute, 5 enquiries per phone per rolling 24 hours; duplicate listing/phone
  enquiries within 24 hours return the original result without a new lead.
  Seller statuses are `CONTACTED`, `VIEWING_ARRANGED`, `CLOSED` and `SPAM`.
  Seller lead responses include customer contact only for the owning seller.
  CAPTCHA remains unimplemented.

## Goods marketplace

Goods use separate persistence and contracts from property listings.

- **Public:** `GET /goods/categories`, `GET /goods`, `GET /goods/:id`.
  Current categories are code-defined version 1 for vehicles and household/
  personal goods. Version 1 fields are validated; unknown fields/schema versions
  are rejected. Offers distinguish sale asking price from rental terms with
  `DAY|WEEK|MONTH` period and optional deposit. Search supports category,
  offer type, rental period, condition, state/city, price range, make/brand,
  vehicle model, fuel/power type, vehicle year range, max mileage and literal
  case-insensitive keyword `q` (trimmed, max 120 chars, `%`/`_`/`\` are literal).
  Title/description keyword search uses escaped `ILIKE` substring matching backed
  by partial `pg_trgm` GIN indexes. Results keep offset pagination and append
  `id DESC` as the stable tie-breaker for every sort.
  Vehicle-only filters reject non-vehicle categories; mileage excludes items
  without mileage.
- **Goods photos:** `POST/GET /goods/drafts/:id/images`,
  `DELETE /goods/drafts/:id/images/:imageId`, and
  `POST /goods/drafts/:id/images/:imageId/cover` manage up to 12 private draft
  photos. `GET /goods/:id/images` returns short-lived signed URLs only for
  eligible published goods. Upload accepts JPEG, PNG and WebP up to 5 MiB,
  decodes and normalizes to JPEG, and requires configured private image storage.
- **Seller:** `POST/GET /goods/drafts`, `GET/PATCH/DELETE /goods/drafts/:id`,
  `POST /goods/drafts/:id/submit`; `GET /seller/goods/reviews`,
  `POST /seller/goods/reviews/:id/return-to-draft`;
  `GET /seller/goods/listings`,
  `POST /seller/goods/listings/:id/lifecycle`.
  Seller draft, review and lifecycle list endpoints accept `q` and
  `sort=UPDATED_DESC|UPDATED_ASC|TITLE_ASC|TITLE_DESC`; `q` matches listing
  title and description. Each page includes the exact filtered `total`.
  Lifecycle actions are `PAUSE`, `CONFIRM_AVAILABLE`, `MARK_SOLD`,
  `MARK_RENTED` and `RENEW`. Publication sets a 90-day expiry. Expired,
  paused, rejected and closed goods are excluded from public reads; renewal
  returns expired goods to draft for resubmission. Transitions and returns are
  audited. Publication requires moderated approval and active seller with
  verified phone/email and owner/dealer capability.
- **Enquiries:** `POST /goods/:id/enquiries`,
  `GET /seller/goods-enquiries`,
  `PATCH /seller/goods-enquiries/:id/status`. Guests or signed-in customers
  submit affirmative consent; after persistence the API reveals only the
  seller's verified phone (no WhatsApp link). Shared property/goods phone limit
  and 24-hour duplicate suppression apply. Leads and status updates are
  seller-scoped; transactional email notifications omit customer contact data.
- **Admin:** `GET /admin/goods`,
  `PATCH /admin/goods/:id/decision`; `GET /admin/goods-duplicates`,
  `POST /admin/goods-duplicates/resolve`. Moderation requires
  `LISTING_MODERATION` scoped to the city. Duplicate suggestions compare
  pending items against pending/published/paused items in the same city,
  category and offer type with exact normalized or similar titles; decisions
  include both revision/timestamp values, an assessment and a reason. Stale or
  already-reviewed pairs conflict. Duplicate assessments are advisory only.

## Provider services and reviews

- **Public services:** `GET /services/categories`, `GET /services`,
  `GET /services/:id`, `GET /services/:id/reviews`. Only published services
  with active categories, service-area localities, active providers and current
  verified identity are public. Service IDs are UUIDs. Locality filtering uses
  JSONB service-area containment backed by a partial `jsonb_path_ops` GIN index
  and requires both the requested locality and a service-area locality to be
  active; results keep offset pagination with `created_at DESC, id DESC`
  ordering.
- **Provider tools:** `GET/POST /provider/services`,
  `PATCH/DELETE /provider/services/:id`,
  `POST /provider/services/:id/submit`,
  `POST /services/:id/enquiries`,
  `GET /provider/service-enquiries`. Submission requires an active category,
  valid service areas and current verified identity. Providers manage only
  their own services and read only their own consented leads. Service enquiries
  require an authenticated active customer, explicit versioned consent,
  optional message, a published service and not the provider's own service.
  The provider's inbox exposes only verified customer contact details. Enquiries
  and notifications commit transactionally without customer contact data or
  message text. Service photos are not supported.
- **Provider moderation/categories:** `GET/POST /admin/service-categories`,
  `PATCH /admin/service-categories/:id`, `GET /admin/services`,
  `PATCH /admin/services/:id/decision`. Category writes require global
  `CONFIGURATION`. Service moderation requires `LISTING_MODERATION`; a city
  grant must cover every service-area locality, while multi-city services
  require global scope. Rejection requires a reason.
- **Reviews:** `POST /reviews` accepts a target username for `USER` context or
  UUID for `LISTING`/`SERVICE`, a 1–5 rating and optional text. Requires
  authentication, a matching recorded listing/service enquiry, no self-review
  and one review per customer/target; new reviews start `PENDING`.
  `GET /profiles/:username/reviews`, `GET /listings/:listingId/reviews` and
  `GET /services/:serviceId/reviews` return approved reviews only, with
  approved-only counts/averages for currently public targets.
- **Admin moderation:** `GET /admin/reviews`,
  `PATCH /admin/reviews/:id/status` (`APPROVED`, `REJECTED`, `HIDDEN`) and
  `GET /admin/reports`,
  `POST /admin/reports/:id/resolve` (`RESOLVED`, `DISMISSED`) with required
  reasons. Listing-linked records use city scope; non-listing/global-only
  targets require a global grant. Self-relevant records are excluded. Report
  resolution does not alter the target.

## Admin catalog, users, dashboard and contact

- **Header advertising:** `GET /ticker-campaigns` returns only scheduled,
  currently active campaigns for the public ticker. `GET/POST
/admin/ticker-campaigns`, `PATCH /admin/ticker-campaigns/:id` and
  `DELETE /admin/ticker-campaigns/:id` require a
  global `CONFIGURATION` grant. Campaign create, update and delete writes are audited; dates and HTTP(S)
  or local-path destinations and tab behavior are validated. Advertising is free in the first
  release; advertiser self-service, payments and campaign analytics are not
  implemented.
- **Catalog:** `GET/POST /admin/property-types`,
  `PATCH /admin/property-types/:id`; `GET/POST /admin/localities`,
  `PATCH /admin/localities/:id`. Requires `CONFIGURATION`. Property types
  require global scope; localities require global or matching city scope.
  Records are deactivated, not deleted. Slugs and locality city identifiers are
  immutable; removing a purpose in use returns `409`. Writes are audited with
  updated field names, not values.
- **Users/dashboard:** `GET /admin/users`,
  `PATCH /admin/users/:id/status` (global `USER_SUPPORT`; suspend requires a
  reason, reactivation returns `ACTIVE`; status changes revoke sessions), and
  `GET /admin/dashboard`. Dashboard counts are permission/location scoped:
  verification/listing/enquiry metrics, active published non-expired inventory,
  global non-admin user totals, and checked-seller counts requiring both
  `SELLER_VERIFICATION` and `LISTING_MODERATION`. Current counts are
  point-in-time, not 90-day cumulative.
- **Contact:** `POST /contact` accepts `{ name, email,
phone?, message }`; the optional phone uses canonical E.164 format. The
  endpoint returns success only after Resend accepts the message and is limited
  to 5 requests per IP/minute. Configure `RESEND_API_KEY`,
  `EMAIL_FROM`, `CONTACT_ADMIN_EMAIL` and `CONTACT_FORM_ENABLED=true` only after
  privacy/legal approval. Contact delivery is enabled in the configured local
  environment; successful Resend acceptance was confirmed on 2026-12-25. Fresh
  environments keep the feature disabled by default. Messages are not
  persisted or retried; timeout outcomes can be uncertain.
- **Payments:** Schema models exist, but payment/subscription APIs and customer
  workflows are not implemented (post-pilot).

## Testing

Build the workspace before running API tests; tests resolve API imports against
`dist`. Unit/HTTP tests mock external services.

`pnpm --filter api test` provisions a disposable integration database on a
loopback host, drops/recreates it, applies checked-in migrations, runs Jest
with the integration URLs pointed at it and removes it afterward. Unless all
ten integration URLs are explicitly supplied, it derives the name from
`API_TEST_DATABASE_URL` or root `DATABASE_URL`. It refuses production mode,
non-loopback hosts and partial explicit integration configuration.

Integration URL variables: `ADMIN_AUTH_INTEGRATION_DATABASE_URL`,
`DEMO_SEED_INTEGRATION_DATABASE_URL`, `ENQUIRY_INTEGRATION_DATABASE_URL`,
`GOODS_DRAFT_INTEGRATION_DATABASE_URL`,
`LISTING_DRAFT_INTEGRATION_DATABASE_URL`,
`LISTING_LIFECYCLE_INTEGRATION_DATABASE_URL`,
`PHONE_VERIFICATION_INTEGRATION_DATABASE_URL`,
`REVIEWS_INTEGRATION_DATABASE_URL`,
`SERVICE_ENQUIRIES_INTEGRATION_DATABASE_URL`,
`SERVICES_INTEGRATION_DATABASE_URL`.

`pnpm --filter api test:unit` runs unit/HTTP suites only and skips integration
suites without URLs. Integration tests may modify data; use only disposable
databases. Local runs mock or omit live Resend, R2/S3, Redis and browser
acceptance; see [Launch readiness](./launch-readiness.md) for open gates and
[Cloudflare R2 local setup](./development/cloudflare-r2-local-setup.md) for the
required local R2 smoke test.

At the time of the DEV-03 performance verification, the full API suite had 12
failures across nine suites unrelated to discovery or access-verification
changes (`demo-seed.integration`, `verification-documents`,
`manual-phone-verification`, `manual-phone-verification.integration`,
`privacy-requests`, `listing-images`, `profile-avatar`,
`admin-verifications.integration` and `admin-email-login.integration`); the same
failures reproduced on the pre-change commit. The focused discovery, search,
pagination, service-area and session-verification suites pass.
