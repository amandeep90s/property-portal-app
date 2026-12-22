# API

The NestJS API is versioned under `/api/v1`. The running OpenAPI document is
the detailed contract:

- Swagger UI: `http://localhost:3001/api/v1/docs`
- OpenAPI JSON: `http://localhost:3001/api/v1/docs-json`

These endpoints are available wherever the API runs; restrict them at the
deployment boundary before public exposure. Request and response schemas are
shared in `packages/contracts`; `packages/api-client` provides a typed client.
All paths in this document include the `/api/v1` prefix unless stated otherwise.

The public `GET /contact/status` reports whether delivery is configured and
enabled without exposing the recipient. The public `POST /contact` endpoint
accepts `{ name, email, message }` and
returns `{ sent: true }` inside the standard success envelope only after
Resend accepts the message. It is limited to five requests per client IP per
minute. Configure `RESEND_API_KEY`, `EMAIL_FROM`, `CONTACT_ADMIN_EMAIL`, and
`CONTACT_FORM_ENABLED=true` in `apps/.env` or the API process environment
only after privacy/legal approval. Disabled or missing configuration and
provider errors return an unavailable error. Messages are not persisted or
retried by the application; timeout outcomes can be uncertain.

## Route overview

- **Service status and health:** `GET /`, `GET /health/live`,
  `GET /health/ready`.
- **Authentication:** `POST /auth/register`, `/auth/verify-email`,
  `/auth/verify-email/resend`, `/auth/login`, `/auth/admin/login/code`, `/auth/admin/login`,
  `/auth/refresh`, `/auth/admin/refresh`, `/auth/logout`, `/auth/forgot-password` and
  `/auth/reset-password` and `/auth/change-password`.
- **Phone verification:** `POST /auth/otp/request`,
  `/auth/otp/verify`.
- **Contact:** `GET /contact/status` reports availability; `POST /contact`
  validates a name, email and message and sends an email to the configured
  admin inbox, subject to the privacy/legal gate.
- **Profiles:** `GET /profiles/me`, `GET /profiles/:username`,
  `PUT /profiles/me`, `PATCH /profiles/me` and
  `POST /profiles/me/capabilities`.
- **Verification:** `GET /verifications/me`; `POST /verifications/drafts`,
  `/verifications/:id/documents` and `/verifications/:id/submit`.
- **Listing catalogs:** `GET /property-types`, `GET /localities`.
- **Goods:** `GET /goods/categories`, `GET /goods`, `GET /goods/:id`;
  `POST/GET /goods/drafts`, `GET/PATCH/DELETE /goods/drafts/:id` and
  `POST /goods/drafts/:id/submit`; `GET /seller/goods/reviews`,
  `POST /seller/goods/reviews/:id/return-to-draft`;
  `GET /seller/goods/listings`, `POST /seller/goods/listings/:id/lifecycle`;
  `POST /goods/:id/enquiries`, `GET /seller/goods-enquiries`, and
  `PATCH /seller/goods-enquiries/:id/status`;
  `GET /admin/goods` and
  `PATCH /admin/goods/:id/decision`; `GET /admin/goods-duplicates` and
  `POST /admin/goods-duplicates/resolve`. Drafts are private and seller-scoped.
  The seller review list exposes only the owner's submitted goods and
  rejection reasons; returning a rejected listing to draft is audited and
  does not publish it. Publication requires scoped human moderation and
  current seller eligibility. Lifecycle actions are `PAUSE`,
  `CONFIRM_AVAILABLE`, `MARK_SOLD`, `MARK_RENTED` and `RENEW`. Only an owned
  published item can be paused; only an owned paused item can be resumed,
  after rechecking seller eligibility. Published or paused sale/rental items
  can respectively be marked sold/rented; these seller-reported outcomes
  cannot currently be reversed. Publication sets a 90-day expiry. Expired
  goods are excluded from public reads and enquiries; `RENEW` returns an
  owned expired item to draft for editing and resubmission. All transitions
  are audited. Apply the checked-in migrations and regenerate Prisma before
  deployment; local PostgreSQL/API integration validation passed on 2026-12-16,
  while browser and configured-environment validation remain outstanding.
  Public search accepts `q`, `category`, `offerType`, `rentalPeriod`,
  `condition`, `stateCode`, `cityName`, inclusive `minPriceInr`/`maxPriceInr`,
  `makeOrBrand`, `model`, `powerType`, inclusive `minYear`/`maxYear`, inclusive
  `maxMileageKm` and `sort`. Text filters are trimmed, non-empty exact matches
  of up to 120 characters, compared case-insensitively. `makeOrBrand` matches
  vehicle make or goods brand; `condition` applies to all categories. Vehicle
  filters (`model`, `powerType`, year and mileage) apply only to vehicle
  categories; a non-vehicle category with any vehicle filter is invalid.
  Mileage is a non-negative safe integer; vehicles or listings without the
  matched attribute are excluded when filtering. `rentalPeriod`
  (`DAY`/`WEEK`/`MONTH`) applies only to rental offers and is invalid with
  `offerType=SALE`. Price bounds compare the listed sale amount or rental rate
  without normalizing rental periods.
  Optional `q` is a trimmed, non-empty string of at most 120 characters,
  matched as one case-insensitive literal substring in title OR description.
  `%`, `_` and backslash have no wildcard meaning. Keyword matching combines
  with all other filters and the existing public-eligibility restrictions.
  The duplicate queue requires a live admin session and location-scoped
  `LISTING_MODERATION` grant. It suggests pending goods matching another
  pending, published or paused item's exact normalized or similar title, city,
  category and offer type. Similar titles share at least two distinct words of
  three or more characters and at least two-thirds of each title's eligible
  words. Decisions include both IDs, revision numbers, exact
  `updatedAt` values from the queue, `SAME_ITEM` or `DIFFERENT_ITEMS`, and a
  required reason. Stale or already-reviewed pairs return conflict.
  Assessments are audited and advisory; they do not publish, reject or block
  either item, and the heuristic is not exhaustive.
  Goods enquiries require affirmative consent, accept guest or signed-in
  customers and return only the seller's verified phone after persistence.
  A shared five-per-phone rolling 24-hour limit applies across property and
  goods enquiries; repeated goods enquiries for the same item and phone are
  suppressed for 24 hours. Goods leads and status changes are seller-scoped
  and audited. An email notification is queued transactionally without
  customer contact information. Runtime validation and privacy approval
  remain required.
- **Listing drafts:** `POST /listings/drafts`; `GET /listings/drafts` and
  `/listings/drafts/:id`; `PATCH /listings/drafts/:id`; `DELETE
/listings/drafts/:id`; `GET` and `PATCH /listings/drafts/:id/details`.
- **Listing images:** `POST` and `GET /listings/drafts/:id/images`,
  `DELETE /listings/drafts/:id/images/:imageId`,
  `POST /listings/drafts/:id/images/:imageId/cover`,
  `GET /listings/:slug/images`, `GET /admin/listings/:id/images`.
- **Listing authority:** `POST /listings/drafts/:id/authority`,
  `GET /seller/listing-authorizations`.
- **Public listings:** `GET /listings`, `GET /listings/:slug`;
  `POST /listings/drafts/:id/submit`.
- **Saved listings:** `GET/POST /saved-listings`,
  `DELETE /saved-listings/:listingId`.
- **Saved searches:** `GET/POST /saved-searches`,
  `PATCH/DELETE /saved-searches/:id`.
- **Viewing requests:** `POST /listings/:id/viewing-requests`,
  `GET /viewing-requests/me`, `GET /seller/viewing-requests` and
  `PATCH /seller/viewing-requests/:id`, `PATCH /viewing-requests/:id/status`.
- **Seller listing lifecycle:** `GET /listings/seller/mine` (optional
  `group=DRAFTS|IN_REVIEW|ACTIVE|APPEALS` filter),
  `POST /listings/:id/renew`,
  `/listings/:id/mark-sold`, `/listings/:id/mark-rented`,
  `/listings/:id/mark-leased`, `/listings/:id/pause` and
  `/listings/:id/confirm-availability`.
- **Admin access and dashboard:** `GET /admin/access/me`,
  `GET /admin/dashboard`.
- **Admin users:** `GET /admin/users`,
  `PATCH /admin/users/:id/status`.
- **Privacy requests:** `POST /privacy-requests`,
  `GET /privacy-requests/me`, `GET /admin/privacy-requests` and
  `PATCH /admin/privacy-requests/:id`.
- **Admin catalog:** `GET` and `POST /admin/property-types`,
  `PATCH /admin/property-types/:id`, `GET` and `POST /admin/localities`,
  `PATCH /admin/localities/:id`.
- **Admin verification review:** `GET /admin/verifications`;
  `POST /admin/verifications/:id/start-review`, `/reject` and `/approve`;
  `GET /admin/verifications/:id/documents`;
  `POST /admin/verifications/:id/documents/:documentId/access`.
- **Admin listing-authority review:** `GET /admin/listing-authorizations`;
  `GET /admin/listing-authorizations/:id/documents`;
  `POST /admin/listing-authorizations/:id/documents/:documentId/access`;
  `POST /admin/listing-authorizations/:id/start-review`, `/approve` and
  `/reject`.
- **Admin listing moderation:** `GET /admin/listings`,
  `GET /admin/listings/:id`, `POST /admin/listings/:id/start-review`,
  `/approve` and `/reject`.
- **Admin reports and reviews:** `GET /admin/reports`,
  `POST /admin/reports/:id/resolve`, `GET /admin/reviews` and
  `PATCH /admin/reviews/:id/status`.
- **Customer duplicate reports:** `POST /listings/:id/duplicate-reports`.
- **Duplicate review and appeals:** `GET /admin/listing-duplicate-candidates`,
  `POST /admin/listing-duplicate-candidates/:id/start-review` and `/resolve`;
  `GET /admin/listing-duplicate-appeals`, `POST /admin/listing-duplicate-appeals/:id/resolve`;
  `GET /seller/listing-duplicate-decisions`, `GET /seller/listing-duplicate-appeals`
  and `POST /listings/:id/duplicate-appeals`.

## Complete API implementation status by role

This inventory covers the service/health routes, all implemented API
capabilities listed above, and planned follow-on and post-pilot APIs. Status reflects
checked-in API behavior, not just database models or planned endpoint names.
Configuration, migration, legal and validation gates are called out separately;
an implemented route is not by itself approval for production use. Paths are
relative to `/api/v1`. Paths marked **proposed** are illustrative only and are
not implemented API contracts.

| Role                   | Required capability / endpoints                                                                                                                                                                                                                                                                          | Status                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Any caller             | Service and health status: `GET /`, `GET /health/live`, `GET /health/ready`                                                                                                                                                                                                                              | Implemented                                                                                                                                              |
| Visitor                | Browse listings: `GET /listings`, `GET /listings/:slug`                                                                                                                                                                                                                                                  | Implemented                                                                                                                                              |
| Visitor                | Read catalogs and public seller profile: `GET /property-types`, `GET /localities`, `GET /profiles/:username`                                                                                                                                                                                             | Implemented                                                                                                                                              |
| Visitor                | View public listing gallery: `GET /listings/:slug/images`                                                                                                                                                                                                                                                | Implemented; requires listing-image storage configuration                                                                                                |
| Customer / any account | Register, verify/resend email, login, refresh/logout, reset/forgot password and signed-in password change: `/auth/register`, `/auth/verify-email`, `/auth/verify-email/resend`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password` | Implemented                                                                                                                                              |
| Customer / any account | Read/update own profile and manage seller/provider capabilities: `GET /profiles/me`, `PUT/PATCH /profiles/me`, `POST/DELETE /profiles/me/capabilities`                                                                                                                                                   | Implemented; removal is audited and blocked while it would strand active or in-review seller content                                                     |
| Customer               | Submit a consented enquiry and reveal seller contact: `POST /listings/:slug/enquiries`                                                                                                                                                                                                                   | Implemented; per-IP and per-phone limits apply, and duplicate phone/listing enquiries are suppressed for 24 hours                                        |
| Owner / dealer         | Verify phone by OTP: `POST /auth/otp/request`, `POST /auth/otp/verify`                                                                                                                                                                                                                                   | WhatsApp-only delivery is implemented; live delivery requires Meta configuration and testing                                                             |
| Owner / dealer         | Create/read/update/soft-delete listing drafts and manage property details: `/listings/drafts` and `/listings/drafts/:id` (including `/details`)                                                                                                                                                          | Implemented                                                                                                                                              |
| Owner / dealer         | Upload, list, delete, choose cover, and view eligible listing images: `/listings/drafts/:id/images` and `/listings/:slug/images`                                                                                                                                                                         | Implemented; S3 configuration required                                                                                                                   |
| Owner / dealer         | Submit verification drafts and documents, check status: `GET /verifications/me`, `POST /verifications/drafts`, `POST /verifications/:id/documents`, `POST /verifications/:id/submit`                                                                                                                     | Partially implemented; synthetic-data-only, disabled by default, and approval is gated                                                                   |
| Owner / dealer         | Submit listing-authority evidence and view own submissions: `POST /listings/drafts/:id/authority`, `GET /seller/listing-authorizations`                                                                                                                                                                  | Partially implemented; synthetic-data-only and production evidence controls remain gated                                                                 |
| Owner / dealer         | Submit a listing for moderation: `POST /listings/drafts/:id/submit`                                                                                                                                                                                                                                      | Implemented; requires verified phone/identity, approved authority evidence, and images                                                                   |
| Owner / dealer         | View and manage listing lifecycle: `GET /listings/seller/mine`, `/listings/:id/pause`, `/confirm-availability`, `/renew`, `/mark-sold`, `/mark-rented`, `/mark-leased`                                                                                                                                   | Implemented; seller-scoped, paginated, private response includes moderation feedback and duplicate-appeal status                                         |
| Owner / dealer         | View and update enquiry response status: `GET /seller/enquiries`, `PATCH /seller/enquiries/:id/status`                                                                                                                                                                                                   | Implemented                                                                                                                                              |
| Owner / dealer         | Receive an email notification when an enquiry is submitted                                                                                                                                                                                                                                               | Implemented through the transactional outbox and worker; Resend configuration is required                                                                |
| Owner / dealer         | Appeal a duplicate-listing decision: `POST /listings/:id/duplicate-appeals` and seller decision/appeal lists                                                                                                                                                                                             | Implemented; locally validated in PostgreSQL/API integration tests; browser and configured-environment validation remain                                 |
| Admin                  | Email-code login, refresh and inspect own grants: `POST /auth/admin/login`, `POST /auth/admin/refresh`, `GET /admin/access/me`                                                                                                                                                                           | Implemented                                                                                                                                              |
| Admin                  | Dashboard and basic marketplace metrics: `GET /admin/dashboard`                                                                                                                                                                                                                                          | Implemented for scoped verification, listing, active-inventory, enquiry and global user counts; additional analytics remain outstanding                  |
| Admin                  | List users and suspend/reactivate accounts: `GET /admin/users`, `PATCH /admin/users/:id/status`                                                                                                                                                                                                          | Implemented; apply the documented session-version migration before enabling status changes                                                               |
| Admin                  | Manage property types and localities: `GET/POST /admin/property-types`, `PATCH /admin/property-types/:id`, `GET/POST /admin/localities`, `PATCH /admin/localities/:id`                                                                                                                                   | Implemented                                                                                                                                              |
| Admin                  | Review identity/business verification, access evidence, start/reject review: `/admin/verifications` and `/admin/verifications/:id/...`                                                                                                                                                                   | Partially implemented; evidence workflow is synthetic-only and gated                                                                                     |
| Admin                  | Approve seller verification: `POST /admin/verifications/:id/approve`                                                                                                                                                                                                                                     | Present but deliberately returns `503`; legal/privacy and evidence-review prerequisites remain unmet                                                     |
| Admin                  | Review listing-authority evidence: `/admin/listing-authorizations` and `/admin/listing-authorizations/:id/...`                                                                                                                                                                                           | Partially implemented; production evidence workflow remains gated                                                                                        |
| Admin                  | Review listing images and moderate listings: `/admin/listings` and `/admin/listings/:id/...`                                                                                                                                                                                                             | Implemented                                                                                                                                              |
| Admin                  | Resolve duplicate candidates and seller appeals: `/admin/listing-duplicate-candidates` and `/admin/listing-duplicate-appeals`                                                                                                                                                                            | Candidate generation runs transactionally when a listing is submitted; locally validated in PostgreSQL/API integration tests; browser validation remains |
| Customer / visitor     | Report a suspected duplicate: `POST /listings/:id/duplicate-reports`                                                                                                                                                                                                                                     | Implemented; optional authentication, published-listing eligibility, and per-IP throttling apply                                                         |
| Admin                  | Resolve safety/content reports: `GET /admin/reports`, `POST /admin/reports/:id/resolve`                                                                                                                                                                                                                  | Implemented; locally validated in PostgreSQL/API integration tests; browser validation remains                                                           |
| Customer / any account | Submit and track privacy requests: `POST /privacy-requests`, `GET /privacy-requests/me`                                                                                                                                                                                                                  | Implemented for authenticated accounts; tracks request type and status only                                                                              |
| Admin                  | Review and update privacy requests: `GET /admin/privacy-requests`, `PATCH /admin/privacy-requests/:id`                                                                                                                                                                                                   | Implemented; requires an admin session and global `USER_SUPPORT`; every read and status change is audited                                                |
| Admin                  | Query/export audit history                                                                                                                                                                                                                                                                               | Audit records are written for documented sensitive operations; an admin audit-log query API is not implemented or specified                              |
| System / seller        | Persist and deliver enquiry notifications (email initially)                                                                                                                                                                                                                                              | Implemented as a background workflow, not an HTTP endpoint                                                                                               |

### Additional MVP and post-pilot API status

The current MVP scope includes the goods marketplace, saved listings/searches
and alerts, viewing requests, reviews, and provider services. This table tracks
implementation status; scope inclusion does not mean the APIs are complete or
validated for release. Payments remain post-pilot, while customer
safety/content reports remain follow-on scope.

The separate goods vertical is included in the MVP but remains incomplete. Its
category endpoint, private draft, moderation and public discovery APIs are
present in source; the catalog is code-defined and is not yet administrable.
The app schema migration and regenerated Prisma client are required in each
target environment. All four checked-in migrations applied cleanly to a fresh
disposable PostgreSQL database, and the goods PostgreSQL/API integration suites
passed locally on 2026-12-16. Goods enquiry endpoints, scoped repository
operations and email outbox handling are implemented and locally validated in
PostgreSQL/API integration tests. Goods expiry/renewal and advisory
similar-title matching are locally validated in API integration tests;
duplicate suggestions remain advisory and browser/deployed validation remains
outstanding. Photo management remains unimplemented.
See [goods requirements](./features/goods-marketplace.md) for
the initial scope and remaining release gates.

| Role                      | Planned endpoints                                                                                                                                                                               | Status                                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Customer                  | Saved listings: `GET/POST /saved-listings`, `DELETE /saved-listings/:listingId`                                                                                                                 | Implemented; authentication required, repeat saves are idempotent, and only currently public listings are returned  |
| Customer                  | Saved searches and alert preferences: `GET/POST /saved-searches`, `PATCH/DELETE /saved-searches/:id`                                                                                            | Implemented; alerts are opt-in email digests (`DAILY`/`WEEKLY`) for currently public matches                        |
| Customer / owner / dealer | Viewing requests: `POST /listings/:id/viewing-requests`, `GET /viewing-requests/me`, `GET /seller/viewing-requests`, `PATCH /seller/viewing-requests/:id`, `PATCH /viewing-requests/:id/status` | Implemented; customer cancel/complete, seller confirm/decline and transactional email notifications                 |
| Customer                  | Submit and read reviews: `POST /reviews`, `GET /profiles/:username/reviews`, `GET /listings/:listingId/reviews`, `GET /services/:serviceId/reviews`                                             | Implemented; recorded enquiry required, one review per target, and only approved reviews are public                 |
| Admin                     | Review moderation: `GET /admin/reviews`, `PATCH /admin/reviews/:id/status`                                                                                                                      | Implemented; moderation supports `USER`, `LISTING` and `SERVICE` contexts                                           |
| Visitor                   | Discover services: `GET /services/categories`, `GET /services`, `GET /services/:id`, `GET /services/:id/reviews`                                                                                | API implemented; UUID detail IDs, active providers/categories/localities and current identity verification required |
| Service provider          | Manage own services: `GET/POST /provider/services`, `PATCH/DELETE /provider/services/:id`, `POST /provider/services/:id/submit`                                                                 | API implemented; submission requires a current verified identity; photos and provider management UI are deferred    |
| Customer                  | Enquire about a service: `POST /services/:id/enquiries`                                                                                                                                         | Implemented; authentication and explicit, versioned consent required; customers must not contact their own service  |
| Service provider          | View customer service enquiries: `GET /provider/service-enquiries`                                                                                                                              | Implemented; active provider profile required; verified customer contacts are returned only after recorded consent  |
| Admin                     | Manage service categories: `GET/POST /admin/service-categories`, `PATCH /admin/service-categories/:id`                                                                                          | API implemented; global `CONFIGURATION` permission required                                                         |
| Admin                     | Moderate services: `GET /admin/services`, `PATCH /admin/services/:id/decision`                                                                                                                  | API implemented; CITY grants must cover every service-area locality; multi-city services require a GLOBAL grant     |
| Seller / admin            | Payments and refunds: `POST /payments/orders`, `POST /payments/verify`, `POST /payments/webhooks/razorpay`, `GET /payments/me`, `POST /payments/:id/refund`                                     | Not implemented (Phase 2; subject to founder approval)                                                              |

### Service enquiries

- `POST /services/:id/enquiries` requires an authenticated active customer and
  explicit consent to share their profile name, when available, and verified
  email and/or phone number with the service provider. The service must be
  published and the provider active with a verified email; providers cannot
  enquire about their own service. The request accepts an optional message and
  the version identifier
  of the consent notice. The route is throttled to 10 requests per minute.
- Enquiry creation, its audit record, provider email notification and outbox
  event are committed in one transaction. The notification email contains the
  public service title only and does not include customer contact details or
  the message. Failed delivery is retried by the worker.
- `GET /provider/service-enquiries` is available only to an active user with
  the service-provider capability and profile. It returns paginated enquiries
  for that provider, including customer name and only verified contact
  details. Reads are audited and use `Cache-Control: no-store`; the endpoint
  is throttled to 60 requests per minute.

### Reviews

- `POST /reviews` requires authentication and accepts a target profile username
  for `USER` reviews, or a target UUID for `LISTING` and `SERVICE` reviews,
  together with a 1–5 rating and optional written review. The customer must
  have a matching recorded listing or service enquiry; a service enquiry can
  qualify for a review of its provider. Users cannot review themselves, and
  the database uniqueness constraint allows one
  review per customer and target. New reviews are `PENDING` until moderated.
- `GET /profiles/:username/reviews` is public and paginated. It returns only
  `APPROVED` reviews and computes the displayed count and average rating from
  approved reviews only. Review reads and submissions use
  `Cache-Control: no-store`; submission is throttled to five requests per
  minute.
- `GET /listings/:listingId/reviews` is public and paginated. It returns only
  approved reviews when the listing is currently public and computes the count
  and average from approved reviews for that listing only. Reviewer output is
  limited to public profile name and username; the response uses
  `Cache-Control: no-store` and is throttled to 60 requests per minute.
- `GET /services/:serviceId/reviews` is public and paginated. It returns only
  approved reviews when the service is currently public and computes the count
  and average from approved reviews for that service only. Reviewer output is
  limited to public profile name and username; the response uses
  `Cache-Control: no-store` and is throttled to 60 requests per minute.

## Response conventions

### Successful responses

Every successful response with a body uses this envelope:

```json
{
  "data": { "message": "Signed out" },
  "meta": { "requestId": "01953d32-62b9-7a52-97df-d76a72b6c0d2" }
}
```

`data` contains the endpoint payload, including pagination fields.
`meta.requestId` matches the `X-Request-Id` response header and the request log
entry. The HTTP status remains authoritative. `HEAD` and `204 No Content`
responses remain bodyless.

### Errors

Errors use `application/problem+json`. The HTTP status remains authoritative
and is repeated in the body:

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

`detail` is a safe user-facing explanation. Unexpected server errors use a
generic detail and do not expose exception messages or stack traces. `instance`
is the request path without the query string. `requestId` matches the response
header and is included in request logs. The optional `errors` array contains
field-level validation issues; an empty path means the issue applies to the
request as a whole. Clients should branch on the HTTP status or a documented
application code and display `detail`, rather than parsing `title`. Unhandled
5xx errors are logged with the request ID; client errors are logged without
request bodies or sensitive values.

## Typed API client

`@repo/api-client` accepts a base URL, endpoint path and Zod payload schema. It
validates the standard response envelope, returns the typed `data` payload,
includes credentials by default for web session cookies, and throws
`ApiClientError` with the HTTP status, parsed Problem Details and request ID
for API errors.

In the web app, use it only from server-only feature methods or Next.js server
actions. Browser components call those server methods; they must not construct
an API URL or import an API client instance. Configure `API_BASE_URL` as the
API origin in the web server environment; an existing value ending in
`/api/v1` is accepted and normalized. The web integration adds `/api/v1`,
forwards only the API's HttpOnly session cookies, and copies refreshed or
cleared API cookies back onto the web origin.

```ts
import { createApiClient } from "@repo/api-client";
import { sessionResponseSchema } from "@repo/contracts";

const api = createApiClient({ baseUrl: "http://localhost:3001/api/v1" });
const session = await api.request("/auth/login", sessionResponseSchema, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
```

Use `requestNoContent` for successful `204` endpoints. The client rejects
malformed success envelopes instead of returning unvalidated data.

## Authentication and profiles

Regular user login establishes HTTP-only cookies. Use the same host for the
web app and API while testing cookie-authenticated requests. Credentialed
browser requests use the configured `WEB_ORIGIN`.

Registration, password reset and password change require new passwords of
8–128 characters, including an uppercase English letter, a lowercase English
letter, a digit and an ASCII punctuation symbol. Existing passwords remain
valid for sign-in.

`POST /auth/change-password` requires a regular authenticated session and
accepts `{ "currentPassword": "...", "newPassword": "..." }`.
An incorrect current password returns 400.
On success the current session receives a new access cookie, other sessions
are revoked, and outstanding password-reset links are invalidated. The route
is limited to five requests per IP per minute; administrator sessions are
not accepted.

Profile endpoints expose the current profile, public username profile, profile
updates and capability enrollment/removal. `DELETE /profiles/me/capabilities`
accepts a JSON body with `capability` set to `OWNER`, `DEALER` or
`SERVICE_PROVIDER` and returns the account's remaining capabilities. Removing
the last OWNER/DEALER capability is rejected while the account has a
non-deleted pending-review, under-review, published or paused listing.
SERVICE_PROVIDER removal is rejected while a non-deleted pending-review or
published service remains. Removal of an existing capability is audited;
repeating a removal is idempotent. Authorization is enforced by each route.
Authenticated responses containing private data use `Cache-Control: no-store`
where applicable.

### Phone verification

Phone verification supports first-time verification through Meta's WhatsApp
Cloud API; changing an already verified number is not supported. An OTP proves
control of the receiving WhatsApp account, not legal identity or SIM ownership.
WhatsApp is the only phone verification channel; there is no SMS fallback.
Users who cannot receive a WhatsApp code cannot complete phone verification.
Real-data processing remains subject to the PRD's legal, privacy and
operational gates.

Both routes require an authenticated session and return `Cache-Control:
no-store`:

- `POST /auth/otp/request` accepts
  `{ "phone": "+919876543210", "whatsappOptIn": true }`. Phone numbers must
  use canonical E.164 format. Before the request, show the user the opt-in:
  "I agree to receive a WhatsApp verification code at this number." The
  response contains `requestId` and `expiresAt`, not the code. The consent
  timestamp and notice version are recorded.
- `POST /auth/otp/verify` accepts
  `{ "requestId": "<uuid>", "code": "123456" }`. Verification atomically saves
  the phone and verified timestamp, consumes the code and writes an audit
  record. A phone already owned by another account cannot be used.

Codes contain six digits, expire after 10 minutes and allow five incorrect
guesses. A new request invalidates earlier pending codes for the account.
There is a 60-second cooldown for the account and target phone, a limit of five
requests per account per hour and five per phone per 24 hours. Limits include
failed deliveries and use PostgreSQL locks across API instances. Codes are
HMACed with a separate key and cleared after use, lockout, expiry during
verification or known delivery failure. Retain request records for at least 24
hours to enforce phone limits; define a privacy-approved retention schedule.
Per-IP throttles use shared Redis storage outside local development and tests;
`REDIS_URL` is required there and the API verifies the Redis connection during
startup. Local development without Redis uses process-local storage. Configure
`TRUSTED_PROXIES` as a comma-separated list of proxy IP addresses or CIDRs;
when unset, forwarded headers are not trusted. The web server signs its
validated client IP and timestamp using `AUTH_PROXY_SECRET`; the API verifies
the HMAC and a 30-second timestamp window before using that address for rate
limits. Set the same independently generated value, at least 32 bytes, in
the root `.env` (or `apps/web/.env.local`) and `apps/.env`. Requests without signed proxy headers
continue to use the API connection address.
In production, the ingress in front of Next.js must overwrite
`X-Forwarded-For` with one validated client IP and remove client-supplied
forwarding headers.

Configure these values in `apps/.env` or the API process environment:

- `PHONE_OTP_HMAC_KEY`: random 32-byte key encoded as 64 hex characters; use
  the same key on every API instance. Coordinated rotation invalidates pending
  codes.
- `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
- `WHATSAPP_GRAPH_API_VERSION`.
- `WHATSAPP_AUTH_TEMPLATE_NAME` and
  `WHATSAPP_AUTH_TEMPLATE_LANGUAGE`: an approved authentication template with
  one code body parameter and a copy-code button; its stated validity must
  match the 10-minute API expiry.

Keep tokens and keys in a secrets manager. The API does not create templates
or handle delivery webhooks. Provider
acceptance does not guarantee delivery; known provider failures are surfaced
and invalidate the pending code. Automated tests mock Meta. Validate real
delivery, template configuration and provider permissions from an authorized
environment with a test recipient before deployment.

#### Manual phone verification (MVP)

In addition to the gated WhatsApp OTP endpoints above, the API provides admin-assisted manual phone verification for Indian mobile numbers:

| Method | Path                                            | Auth / Permission                             | Summary                                                                                                                                                                              |
| ------ | ----------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST` | `/api/v1/phone-verification/submit`             | Authenticated active user (throttled: 5/min)  | Normalizes Indian mobile number to `+91XXXXXXXXXX`, invalidates any prior verification, and creates a `PENDING` `MANUAL` request. Rejects duplicate active pending requests (`409`). |
| `GET`  | `/api/v1/phone-verification/status`             | Authenticated user                            | Returns current phone verification status (`NOT_SUBMITTED`, `PENDING`, `VERIFIED`, `REJECTED`), normalized number, timestamps, and latest rejection reason.                          |
| `GET`  | `/api/v1/phone-verification/history`            | Authenticated user                            | Returns paginated verification request history for the authenticated user (`page`, `pageSize`).                                                                                      |
| `POST` | `/api/v1/phone-verification/cancel`             | Authenticated active user (throttled: 10/min) | Cancels the active `PENDING` request and resets `phoneVerificationStatus` to `NOT_SUBMITTED`.                                                                                        |
| `GET`  | `/api/v1/admin/phone-verifications`             | Admin session + global `USER_SUPPORT`         | Lists requests with `status` filter, `q` search (mobile, name, email), account types, previous status, and pagination. Excludes the caller's own requests.                           |
| `GET`  | `/api/v1/admin/phone-verifications/:id`         | Admin session + global `USER_SUPPORT`         | Returns request details and the user's verification history.                                                                                                                         |
| `POST` | `/api/v1/admin/phone-verifications/:id/approve` | Admin session + global `USER_SUPPORT`         | Approves a `PENDING` request transactionally, sets `User.phone`, `phoneVerifiedAt`, `phoneVerifiedById`, and `phoneVerificationStatus = 'VERIFIED'`, and writes an audit log.        |
| `POST` | `/api/v1/admin/phone-verifications/:id/reject`  | Admin session + global `USER_SUPPORT`         | Rejects a `PENDING` request with a mandatory `reason` (3–500 chars), clears verified phone fields, sets `phoneVerificationStatus = 'REJECTED'`, and writes an audit log.             |

### Admin authentication and permissions

Admin login is separate from regular user login. `POST /auth/admin/login/code`
validates the email and password and sends a six-digit code to the verified
email address. `POST /auth/admin/login` verifies email, password and the
emailed code. Codes expire after ten minutes, are stored as keyed hashes, and
are consumed atomically; requesting a new code replaces the previous one.
Account or role changes invalidate pending codes.
Successful verification creates a session with a 24-hour sliding inactivity
limit and a 30-day absolute limit. Access cookies last 15 minutes.
`POST /auth/admin/refresh` accepts `{ "activity": boolean }` and rotates the
refresh token; only a request reporting activity extends the inactivity limit,
never beyond the absolute limit. Regular sessions have a 30-day inactivity
limit and the same 30-day absolute limit; `/auth/refresh` accepts only regular
sessions. Expiry is enforced using the database clock. Every access token is
bound to its live session, so revocation also invalidates existing access
tokens. The session-lifetime migration revokes all pre-existing sessions;
apply it and regenerate the Prisma client before deploying the new code.
Signing out, changing the email, account status or password, or changing
the ADMIN role revokes the session. Password-only login, existing access
tokens and regular refresh tokens cannot be used while the account has the
ADMIN role. Admins must not also have seller roles.

Code requests and verification attempts share a limit of five per normalized
email per ten-minute fixed window, including successful attempts. Email
delivery requires the existing `RESEND_API_KEY` and `EMAIL_FROM` configuration.
Per-IP throttles use shared Redis
storage outside local development and tests. Set `TRUSTED_PROXIES` to the
explicit proxy IP/CIDR allowlist when deployed behind a proxy; otherwise the
API uses the direct connection address.

`GET /admin/access/me` returns the caller's current grants. This is
informational, not an authorization decision for any resource. Admin routes
check active session, permission, grant expiry and matching country/state/city
within the actual database operation. A CITY grant does not authorize a
GLOBAL-only operation. Sensitive reads and writes are audited where
implemented. Scope is evaluated at the start of each database statement;
coordinate concurrent grant revocations with sensitive operations if stricter
serialization is required.

#### Dashboard and user support

`GET /admin/dashboard` requires an active admin session. It returns
permission- and location-scoped counts for verification queues, listings and
enquiries. `users.total` counts non-deleted, non-admin users and requires a
GLOBAL `USER_SUPPORT` grant. `listings.activeInventory` requires
`LISTING_MODERATION` and counts only published, non-deleted listings that have
not expired and whose seller is active and not deleted; `listings.published`
remains a status-only count. `enquiries.total`, `enquiries.valid`,
`enquiries.spam` and `enquiries.contactRevealed` require
`LISTING_MODERATION` and are scoped by the associated listing's city,
including enquiries on deleted listings. These are all-time counts.
`sellers.checkedWithPublishedListing` requires both `SELLER_VERIFICATION` and
`LISTING_MODERATION`. It counts each active, non-deleted owner/dealer account
once when it has a verified phone, a non-expired verified identity and at least
one published, non-deleted, unexpired listing. Verification location and
listing city are each checked against their corresponding grant scope.
Dealer-business verification is not required for this measure.
This is a current point-in-time count, not a 90-day cumulative total.
`enquiries.valid` excludes enquiries currently marked as spam; repeated
phone/listing enquiries suppressed by the enquiry flow are not stored as new
records. Enquiry counts are all-time. A result is `null` if the caller lacks
the required permission; an authorized scope with no records returns zero
counts. Dashboard reads are audited. Other analytics remain outstanding.
Deploy the updated API and Web contract together; the dashboard response
schema requires these metrics.

`GET /admin/users` lists non-deleted, non-admin users. `page` and `pageSize`
default to 1 and 20; page size is at most 50. `PATCH /admin/users/:id/status`
accepts `SUSPENDED` with a required reason or `ACTIVE` to reactivate. Both
routes require a GLOBAL `USER_SUPPORT` grant. A status change increments the
session version and revokes refresh tokens transactionally. Apply the
session-version migration and deploy updated authentication code to every API
instance before enabling status changes.

#### Reports and review moderation

`GET /admin/reports` and `GET /admin/reviews` accept an optional `status`,
`page` (1–10,000, default 1) and `pageSize` (1–50, default 20). Both return
paginated records and require an active admin session. An active
`LISTING_MODERATION` grant is evaluated against the associated listing's
city for listing reports and listing-context reviews, including reports of
those reviews. User/service targets, missing targets and non-listing reviews
require a GLOBAL grant. Reports filed by the caller or concerning the caller,
and reviews authored by or about the caller, are excluded. Queue reads with
no applicable grant return an empty list. Reads are audited.

`POST /admin/reports/:id/resolve` accepts `status` (`RESOLVED` or
`DISMISSED`) and a non-empty `reason` (maximum 500 characters). An `OPEN` or
`UNDER_REVIEW` report is closed with reviewer and timestamp; its target is not
automatically changed. `PATCH /admin/reviews/:id/status` accepts `status`
(`APPROVED`, `REJECTED` or `HIDDEN`) and the same required reason. Allowed
transitions are pending to approved/rejected, approved to hidden, hidden to
approved/rejected, and rejected to approved. Changes and reasons are audited
transactionally. Missing, out-of-scope, conflicting, already-finalized or
invalid-transition records return 404.

`POST /listings/:id/duplicate-reports` accepts an optional trimmed description
(up to 2,000 characters) and does not require authentication. When a valid
access token is supplied, the report is associated with that user. The route
only accepts currently published, unexpired listings with active sellers,
rejects reports by the listing owner, and is throttled to five submissions per
minute per IP. It creates an open `DUPLICATE_LISTING` report and a corresponding
audit record in one transaction. The response contains the report ID, `OPEN`
status and creation time. Review submission and approved profile, listing and
service review reads are implemented as described in the Reviews section.

#### Duplicate review and seller appeals

The routes below require the duplicate-appeals, duplicate-review generations
and matching-revision database migrations and a regenerated Prisma client.
Listing submission generates candidate rows and creates a new review
generation after matching-field or photo changes. Existing pending candidates
are retained, and historical decisions and appeals remain linked to their
original generation. A pending appeal on a pair blocks the new generation and
submission until resolved. A previously rejected duplicate returns to
moderation when its new review starts; it is not automatically published.
Superseded decisions cannot receive new appeals.
Existing drafts with reviewed pairs are conservatively marked changed during
the revision migration. These duplicate-review and appeal APIs passed local
PostgreSQL/API integration validation on a fresh disposable database with the
checked-in migrations on 2026-12-16; configured-environment and browser
validation remain outstanding. Threshold calibration against reviewed local
inventory also remains outstanding.
Scores never cause
automatic rejection. `GET /admin/listing-duplicate-candidates` returns the
matched-signal summaries and accepts `page`, `pageSize` and optional `status`;
both listings must fall within the moderator's active `LISTING_MODERATION`
grants. An active admin session is required. Candidates involving the
moderator's own listings are excluded. Soft-deleted counterparts remain
visible to authorized reviewers so existing appeals can be handled, but
cannot be used to start review or confirm a duplicate.

`GET /admin/listing-duplicate-candidates/:id/comparison` returns both listings
in candidate order, including their status, deletion flag, property details,
address and photo count. It applies the same active session, both-city grant
and self-review checks as the queue, returns 404 when unavailable, disables
caching and audits successful reads. It does not return separate seller contact
details, verification evidence, storage keys or signed image URLs. Listing
text and addresses are moderator-only and may contain seller-entered content.

`GET /admin/listing-duplicate-candidates/:id/images` uses the same pair scope
and self-review checks, audits successful reads, and returns separate photo
lists for both pair members. The response is not cached; URLs are short-lived
and storage keys are never returned. Listing-image storage must be configured.

`POST /admin/listing-duplicate-candidates/:id/start-review` accepts
`listingId` and a required `reason` and moves a published listing in a pending
pair to `PENDING_REVIEW`. `POST /admin/listing-duplicate-candidates/:id/resolve`
accepts `status` and `reason`; `DUPLICATE` also requires the pair's
`listingId`, which must already be `PENDING_REVIEW` or `UNDER_REVIEW` and is
then rejected. `NOT_DUPLICATE` and `AUTHORIZED_CO_LISTING` leave listing
statuses unchanged. Publication approval rejects listings with any unresolved
candidate whose other listing is not deleted, regardless of score. Rejected listings, enquiries and audit history
are preserved.

An active owner/dealer can use `GET /seller/listing-duplicate-decisions` to
find candidate IDs for their own rejected listings and submit
`POST /listings/:id/duplicate-appeals` with `candidateId` and `reason`. Only
one appeal per candidate can be pending. `GET /seller/listing-duplicate-appeals`
shows the seller's appeals and outcomes. Seller responses contain a generic
duplicate reason; private moderator notes and the other seller's information
are not returned.

Moderators can use `GET /admin/listing-duplicate-appeals` and
`POST /admin/listing-duplicate-appeals/:id/resolve`. The latter accepts
`status` (`UPHELD` or `OVERTURNED`) and `reason`; an overturn additionally
requires `outcome` (`NOT_DUPLICATE` or `AUTHORIZED_CO_LISTING`). An upheld
decision leaves the listing rejected; an overturned one returns it to
`PENDING_REVIEW` for normal approval, not automatic publication. Lists use
page 1–10,000 and page size 1–50, defaulting to 1 and 20. Reasons are trimmed
and limited to 500 characters. Missing, out-of-scope, ineligible or already
resolved resources return 404. Reads and changes are transactionally audited.
The existing listing-review endpoint only returns pending or under-review
listings. The pair comparison and image endpoints also cover published,
rejected and soft-deleted pair members.

#### Verification review

`GET /admin/verifications` returns a paginated queue (`page` 1–10,000,
default 1; `pageSize` 1–50, default 20). `POST
/admin/verifications/:id/start-review` moves a pending record to under review.
`POST /admin/verifications/:id/reject` rejects an under-review record with a
reason. `POST /admin/verifications/:id/approve` always returns 503; approval
must remain disabled until evidence review, phone verification and
legal/privacy prerequisites are satisfied.

These routes require an active admin session and a `SELLER_VERIFICATION`
grant scoped to the immutable submission location. Self-review is denied.
Queue reads and successful transitions are audited transactionally. Existing
records without a location snapshot are accessible only to global reviewers.

#### Local development admin seed

For local development only, the separate `pnpm db:seed:admin` command creates a
new admin user and its initial access data from the root `.env`. It is limited
to loopback database URLs and refuses production mode. Set
`ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` and `ADMIN_SEED_GRANTOR_EMAIL`.
The local seed defaults to all permissions with global scope. Optional
`ADMIN_SEED_PERMISSION` and `ADMIN_SEED_SCOPE_TYPE` overrides restrict access.
The grantor must be a
different existing active, email-verified account. For `CITY` scope, also set
`ADMIN_SEED_COUNTRY_CODE`, `ADMIN_SEED_STATE_CODE` and `ADMIN_SEED_CITY_NAME`;
leave them empty for `GLOBAL` scope. Use one of `USER_SUPPORT`,
`LISTING_MODERATION`, `SELLER_VERIFICATION`, `PRIVACY_REVIEW`, `BILLING`,
`CONFIGURATION` or `AUDIT_READ`, or `ALL` (the default).
`ALL` and `USER_SUPPORT` require `GLOBAL`; scope defaults to `GLOBAL`.

The seed hashes the configured password and creates the user, `ADMIN` role,
initial scopes and an audit record listing all granted permissions in one transaction.
`ALL` expands the database permission enum, including every current permission.
It refuses to overwrite an
existing account. The default demo seed does not create an admin. For shared
or deployed environments, provision admins offline with a verified email,
the ADMIN role, only the necessary scopes and an audit record.

Admin authentication migration history was rewritten for development.
Recreate a disposable development database, apply the migrations, regenerate
the Prisma client, seed the required operator and admin, and restart the API
and web app. Do not apply this rewritten history to an existing database with
data that must be retained. Synchronize API and PostgreSQL clocks; the
database enforces session expiry independently.

### Admin catalog

These routes manage product-owned property types and localities, not the
country/state/city catalog. All require an active admin session and
`CONFIGURATION` permission checked in the database. Property types require a
GLOBAL grant. Localities require a GLOBAL grant or a CITY grant matching the
canonical country, state and city. A city grant does not authorize property
types. Lists are scoped; an inaccessible or nonexistent record returns 404 on
update, while a create without permission returns 403.

- `GET /admin/property-types` lists active and inactive types.
- `POST /admin/property-types` creates a type.
- `PATCH /admin/property-types/:id` updates a type.
- `GET /admin/localities` lists accessible localities.
- `POST /admin/localities` creates a locality.
- `PATCH /admin/localities/:id` updates a locality.

Lists accept `page` (1–10,000, default 1) and `pageSize` (1–50, default 20)
and return `items`, `page`, `pageSize` and `hasMore` in `data`. A conflicting
slug returns 409. Creation examples:

```json
{
  "name": "Synthetic property type",
  "slug": "synthetic-property-type",
  "sortOrder": 10,
  "isActive": true,
  "purposes": ["SALE", "RENT"]
}
```

```json
{
  "countryCode": "IN",
  "stateCode": "PB",
  "cityName": "Pathankot",
  "name": "Synthetic locality",
  "slug": "synthetic-locality",
  "aliases": ["Synthetic area"],
  "postalCode": null,
  "isActive": true
}
```

City values are resolved against `country-state-city` and stored canonically.
Slugs use lowercase ASCII letters, numbers and single hyphens; names and
aliases may use local languages. At most 30 aliases are accepted. Property
types need at least one unique purpose from SALE, RENT, LEASE and PG. PATCH
accepts a non-empty subset of mutable fields; `postalCode` can be cleared with
`null`, and `aliases` and `purposes` replace their lists. Slugs and locality
city identifiers cannot be edited after creation. Removing a purpose used by
any listing returns 409. Deactivation hides a record from active public reads;
records are not deleted. Successful writes are audited transactionally with
the actor, record ID and updated field names, not values.

## Privacy requests

`POST /privacy-requests` requires an authenticated account and accepts only
`requestType`: `ACCESS`, `CORRECTION`, `DELETION`, `CONSENT_WITHDRAWAL` or
`GRIEVANCE`. `GET /privacy-requests/me` returns only that account's requests.
Both routes return `Cache-Control: no-store`; submission and listing are
audited transactionally. Lists accept `page` (1–10,000, default 1) and
`pageSize` (1–50, default 20).

`GET /admin/privacy-requests` and `PATCH /admin/privacy-requests/:id` require
an active admin session and a GLOBAL `USER_SUPPORT` grant. The list accepts
the same pagination parameters and an optional `status`. Admin status updates
require a reason and allow `OPEN` to move to `IN_REVIEW`, `COMPLETED` or
`REJECTED`; `IN_REVIEW` can move to `COMPLETED` or `REJECTED`. Completed and
rejected requests receive a `resolvedAt` timestamp and are terminal.

These endpoints record and track requests; they do not execute data export,
correction, deletion or consent changes. Such handling remains subject to the
privacy, retention and legal launch gates. Requests are associated with the
authenticated account, so anonymous submission is not supported.

## Verification foundation

`GET /verifications/requirements` requires an authenticated account and returns
the account-type verification requirement matrix. An optional
`accountType` filter accepts `OWNER`, `DEALER`, `BUILDER_DEVELOPER` or
`SERVICE_PROVIDER`. Builder/developer support is descriptive foundation only;
it does not activate a new role or account capability.

The foundation keeps these verification dimensions separate:
`IDENTITY_VERIFICATION`, `BUSINESS_VERIFICATION`,
`OWNERSHIP_VERIFICATION`, `LISTING_AUTHORITY_VERIFICATION` and
`PROFESSIONAL_CREDENTIAL_VERIFICATION`. Status transitions are enforced in
backend verification services. Existing persistence values remain backward
compatible (`NOT_SUBMITTED`/`UNDER_REVIEW`) while foundation responses and
transition rules include the proposed `NOT_STARTED`/`IN_REVIEW` aliases.
This foundation does not mark a user verified or activate automated eKYC.

## Verification documents

This is a synthetic-data-only development foundation, not a production
document workflow. It is disabled by default and refuses to operate unless
`NODE_ENV` is `development` or `test`. Do not upload real identity or property
documents before legal/privacy review and the remaining controls are complete.
An environment flag does not establish that a file is synthetic.

Authenticated routes return `Cache-Control: no-store`:

- `POST /verifications/drafts` accepts `verificationType` of `IDENTITY`,
  `DEALER_BUSINESS` or `RERA_AGENT_REGISTRATION` and creates a
  `NOT_SUBMITTED` draft. A new draft is refused while the same account has a
  draft, pending request or request under review for that type. Different
  types remain independent. A rejected request does not block a new draft.
- `POST /verifications/:id/documents` accepts multipart form data with
  `documentType` and one file (maximum 5 MiB). Only the draft owner can upload.
  A subsequent upload replaces the current document while retaining older
  versions. Identity accepts `PAN`, `VOTER_ID`, `DRIVING_LICENCE` and
  `PASSPORT`; the other types accept `BUSINESS_REGISTRATION` and
  `RERA_CERTIFICATE`, respectively. Aadhaar and `OTHER` are not accepted.
- `POST /verifications/:id/submit` moves the owner's draft to `PENDING`. It
  requires an active, email-verified account, verified phone, exactly one
  current matching document and a recognized profile location. The API checks
  the S3 object exists with the recorded size and AES256 encryption, and
  records a canonical immutable submission-location snapshot. The transition
  and audit record commit together. Submission also refuses an existing
  pending or under-review request of the same type, including one created
  before this guard was introduced. Once submitted, a draft cannot be replaced
  or submitted again. Retry limits are not implemented.
- `GET /admin/verifications/:id/documents` lists metadata for a pending or
  under-review verification.
- `POST /admin/verifications/:id/documents/:documentId/access` returns a
  signed download URL valid for 60 seconds. Both admin routes require an
  active admin session and an applicable `SELLER_VERIFICATION` grant
  against the immutable submission location; self-review is denied.

PDF, PNG and JPEG files are checked for a matching file signature. This is not
malware scanning, proof of document type or full file validation. Original
filenames are not retained, and object keys are random. Prior versions remain
in private storage and are not accessible through review URLs. Draft
cancellation, owner download and deletion are not implemented. Synthetic
submission does not collect legal consent. Approval remains disabled.

Use a dedicated AWS S3 bucket containing only synthetic fixtures, with all
four bucket-level Block Public Access settings enabled. Configure
`VERIFICATION_DOCUMENTS_ENABLED=true`,
`VERIFICATION_DOCUMENTS_BUCKET` and `VERIFICATION_DOCUMENTS_REGION`; provide
AWS credentials through the SDK credential chain. Grant the API
`s3:GetBucketPublicAccessBlock` on the bucket and `s3:PutObject`,
`s3:GetObject` and `s3:DeleteObject` only on the
`verification-documents/` prefix.

The API checks bucket-level public-access blocking before upload or issuing a
review URL, requests S3-managed AES256 encryption and does not set a public
ACL. Enforce these settings through infrastructure policy and prevent later
changes. Review bucket policies, access points and IAM for unintended access.
Signed URLs are bearer credentials: do not log or share them. They remain
usable until expiry even if an admin grant is revoked.

The API audits uploads, replacements, submissions, document-list requests and
review URL requests, but cannot tell whether or how often a URL was used.
Enable and verify S3 object-level access logging or CloudTrail data events.
S3 and PostgreSQL are not one transaction; failed uploads attempt cleanup, but
network or commit ambiguity can leave orphan objects or records needing
investigation. Monitor reconciliation messages and compare database references
before removing objects. Do not configure lifecycle deletion of referenced
objects. A tested reconciliation and retention/deletion process is required
before real-data handling.

## Listing catalogs and drafts

### Catalog reads

- `GET /property-types?purpose=SALE&page=1&pageSize=20` returns active
  property types and supported purposes. `purpose` is optional and may be
  SALE, RENT, LEASE or PG.
- `GET /localities?countryCode=IN&stateCode=PB&cityName=Pathankot` returns
  active localities for a recognized city, including configured aliases.

Both routes accept `page` and `pageSize` (maximum 50). Country/state/city names
and codes come from `country-state-city`. Localities and property types are
product-managed and may return empty results until catalog data is configured.

### Seller drafts

An active, email-verified account with an OWNER or DEALER capability can create
and manage only its own drafts. Admin accounts cannot use these routes.
Verified phone and identity are not required merely to create a draft; they
are prerequisites for submission.

- `POST /listings/drafts` creates a draft.
- `GET /listings/drafts` lists the caller's drafts; page size is at most 50.
- `GET /listings/drafts/:id` reads one owned draft.
- `PATCH /listings/drafts/:id` updates one owned draft.
- `DELETE /listings/drafts/:id` soft deletes an owned draft and returns 204.
  A nonexistent, deleted, non-owned or non-draft listing returns 404.
- `GET /listings/drafts/:id/details` returns saved details or `null`.
- `PATCH /listings/drafts/:id/details` creates or partially updates details.
  Omitted fields are unchanged; nullable fields can be cleared with `null`.
  At least one field is required.

Draft routes require authentication and return `Cache-Control: no-store` on
success. Seller ID, status and slug are controlled by the server; a draft slug
is stable when its title changes. Creation, updates and soft deletion have
transactional audit records without field values. Deleted records remain in
the database and are excluded from draft reads and edits. Restore and permanent
deletion are not implemented.

Minimum create body:

```json
{
  "title": "Synthetic plot",
  "description": "",
  "purpose": "SALE",
  "propertyTypeId": "<property-type-uuid>",
  "countryCode": "IN",
  "stateCode": "PB",
  "cityName": "Pathankot",
  "priceType": "TOTAL"
}
```

The selected type must be active and support the purpose. Optional
`localityId` must be active and belong to the canonical city. The API derives
country and state display names from the location catalog, not client-supplied
names. If a referenced type or locality is later deactivated, an edit must
replace or clear the inactive reference.

Optional draft fields include `address`, `price`, `negotiable`, `areaValue`,
`areaUnit`, `areaBasis`, `bedrooms`, `bathrooms` and `furnishing`. Send whole
INR `price` as a decimal string, or `null` for price on request; `"0"` remains
an explicit zero. Send `areaValue` as a positive decimal string with at most
two fractional digits together with `areaUnit`, or clear both with `null`.
Responses also use strings for price and area to avoid numeric precision loss.
Area normalization is not performed; edits to area or location clear any
previous normalized value.

Property details accept `availabilityDate` (calendar date in `YYYY-MM-DD`),
`depositAmountInr`, `maintenanceAmountInr`, `maintenanceIncluded`,
`brokerageAmountInr`, `brokerageDisclosure`, `pgPriceBasis`,
`pgSharingCapacity`, `pgMeals`, `reraRegistrationNumber`, `plotDimensions`,
`facing`, `floorNumber`, `totalFloors`, `constructionYear`,
`possessionStatus`, `parking` and `gatedCommunity`. Money amounts are
non-negative whole-INR strings within the PostgreSQL BIGINT range; `null`
means unknown or unset and `"0"` remains explicit zero. Negative floor
numbers may represent a basement; sharing capacity must be positive. Seller
provided RERA numbers are not verified.

Drafts may be incomplete: the API validates individual field types and ranges
but does not enforce category/purpose applicability, brokerage field
combinations or publication completeness. Tenant preferences and guest/gender
rules are not accepted pending policy/legal review. Road width is not accepted
until its unit is specified. Additional attributes and mandatory PG charges
are not implemented.

## Listing authority evidence

This is a synthetic-data-only development foundation for per-listing authority
review, disabled unless `VERIFICATION_DOCUMENTS_ENABLED=true` in development
or test. It records that evidence was reviewed for authority to advertise a
specific listing; it does not verify ownership, title or legal rights.

`POST /listings/drafts/:id/authority` uploads one PDF, JPEG or PNG document
(maximum 5 MiB) for an owned draft. The seller must be active,
email-verified, an OWNER or DEALER, with verified phone and identity. Evidence
types are property tax record, utility bill, sale-deed excerpt or allotment
letter for an OWNER, and owner authorization for an authorized representative
or dealer. `GET /seller/listing-authorizations?listingId=:uuid` returns the
caller's submission history and rejection reasons for an owned listing.
Aadhaar and unsupported types are not accepted.

Uploads use the configured private bucket. Listing, authorization, document
metadata and audit event are committed together. Failed database writes
attempt object cleanup; cleanup failure returns a service error and logs a
reconciliation key without logging document data. Filenames are replaced by
generated names.

Admin routes require an active admin session and a matching
`LISTING_MODERATION` grant; city grants are checked against listing location:

- `GET /admin/listing-authorizations` returns a paginated queue with optional
  PENDING or UNDER_REVIEW status filter.
- `GET /admin/listing-authorizations/:id/documents` lists current evidence
  metadata without storage keys.
- `POST /admin/listing-authorizations/:id/documents/:documentId/access`
  creates a signed URL expiring after 60 seconds.
- `POST /admin/listing-authorizations/:id/start-review` moves a pending
  submission to UNDER_REVIEW.
- `POST /admin/listing-authorizations/:id/approve` approves when current
  evidence exists.
- `POST /admin/listing-authorizations/:id/reject` records a rejection reason.

Queue reads, evidence metadata reads, document-access requests and decisions
are audited transactionally. Seller contact data and storage keys are not
returned. Real consent wording/versioning, retention and deletion policy,
malware scanning, review expiry/revocation, evidence replacement and owner
confirmation remain future work.

## Listing submission, moderation and discovery

### Listing images

Image storage is disabled by default. Configure `LISTING_IMAGES_ENABLED=true`,
`LISTING_IMAGES_BUCKET` and `LISTING_IMAGES_REGION` and provide AWS credentials
through the SDK credential chain. Use a dedicated S3 bucket with all four
bucket-level Block Public Access settings enabled; do not share it with private
verification documents. Grant `s3:GetBucketPublicAccessBlock` on the bucket
and `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` only on the
`listing-images/` prefix. Enforce private access and encryption in bucket and
IAM policies as well; the API cannot rule out every access-point or IAM policy.
Keep the configured bucket stable while referenced images exist.

An authenticated, email-verified owner or dealer can upload, list and delete
images or select a cover on an owned, non-deleted draft. Uploads accept one
JPEG, PNG or WebP of at most 5 MiB, with a maximum of 20 images per listing.
The API decodes and re-encodes the image as JPEG, strips metadata, and scales it
to at most 2048 pixels per side. These bounded uploads pass through the API;
large direct-to-S3 uploads and additional image variants are not implemented.
The first image becomes the cover; deleting it selects the next image.

Reviewers with the applicable listing-moderation grant can list images of
pending or under-review listings. The public gallery is available only for
currently published, unexpired listings owned by an active seller. Gallery
responses contain 60-second signed URLs rather than separate storage-key
fields; the URL itself contains the opaque object key. Signed URLs are bearer
credentials and remain usable until expiry even if access is revoked; do not
log or share them. Image writes and reviewer gallery reads are audited.
The public web gallery and seller draft workspace consume these endpoints; the
seller UI supports private draft photo upload, removal and cover selection.
Reviewer gallery UI, account-level quotas, malware scanning and image
reordering are not implemented. Per-IP throttles share Redis storage outside
local development and tests.

S3 and PostgreSQL are not one transaction. Failed writes attempt cleanup;
ambiguous commits and cleanup failures are logged for reconciliation. A delete
commits the database change before object cleanup; a cleanup failure returns
503 and requires operator reconciliation. Soft-deleting a draft does not
delete its image objects. Do not configure lifecycle deletion of referenced
objects. Validate access policies and these workflows on a configured
environment before using real images.

### Seller submission

`POST /listings/drafts/:id/submit` requires an active, email-verified owner or
dealer account with a verified phone. The listing needs a description of at
least 20 characters, price, area and unit, area basis and locality. It must
also have an unexpired verified identity record, approved unexpired
listing-authority record submitted by that seller, and at least one listing
image. Missing requirements are returned in the Problem Details `errors`
array without changing the draft. Success changes DRAFT to `PENDING_REVIEW`
and writes an audit record in the same transaction.

The separate synthetic-only listing-authority submission and review flow is
documented above. Real authority documents remain disabled until privacy/legal
approval. Admin approval cannot bypass seller verification, authority evidence
or image requirements.

### Administrator moderation

`/admin/listings` routes require an active admin session and an applicable
`LISTING_MODERATION` grant. City grants apply only to listings in their city;
global grants cover all cities.

- `GET /admin/listings` returns a paginated queue; `status` optionally filters
  to PENDING_REVIEW or UNDER_REVIEW.
- `GET /admin/listings/:id` returns in-scope review fields, including address
  and photo count, but not seller contact details or private evidence.
- `POST /admin/listings/:id/start-review` moves a pending listing to
  UNDER_REVIEW.
- `POST /admin/listings/:id/approve` publishes a listing under review only
  while phone, identity, authority and image requirements still pass.
- `POST /admin/listings/:id/reject` moves a listing under review to REJECTED
  and records the moderator's reason in the audit log.

Queue and detail reads and decisions are audited. Queue responses contain
summary fields; only the scoped review-detail route includes the exact address.
Rejected listing editing and resubmission are not included.

### Seller listing lifecycle

The seller lifecycle routes require an active, email-verified owner or dealer
session and the listing owner. Each successful transition and availability
confirmation is recorded in the same transaction as the listing update.

- `GET /listings/seller/mine` returns paginated summaries for the current
  seller's non-deleted listings, including lifecycle timestamps. The optional
  `group` query filters to drafts, submitted/in-review, active/closed, or
  rejected/appeal listings before pagination; omitting it preserves the
  unfiltered response. It includes a moderation reason from the rejection audit
  record or duplicate decision, and the status of any duplicate appeal. It
  omits private addresses and is `no-store`.
- `POST /listings/:id/mark-sold` closes a non-expired sale listing.
- `POST /listings/:id/mark-rented` closes a non-expired rental or PG listing.
- `POST /listings/:id/mark-leased` closes a non-expired lease listing.
- `POST /listings/:id/pause` moves a published listing to `PAUSED`.
- `POST /listings/:id/confirm-availability` updates
  `lastConfirmedAvailableAt`; it also resumes a paused listing to `PUBLISHED`.
- `POST /listings/:id/renew` moves an expired listing to `DRAFT`, clears its
  previous publication/expiry/availability dates and requires it to be
  submitted and moderated again. A listing whose expiry timestamp has passed
  can be renewed before the background expiry scan runs.

The API reads `LISTING_LIFETIME_DAYS` from `apps/.env` or its process
environment. It must be an integer from 60 through 90; the default is 90 days.
Admin approval sets the listing expiry and initial availability confirmation
timestamps. The worker changes expired `PUBLISHED` or `PAUSED` listings to
`EXPIRED` and records an audit event. It scans every 60 seconds by default;
`LISTING_EXPIRY_POLL_INTERVAL_MS` adjusts the interval (minimum 1 second).
Pre-expiry reminders and configurable availability-reconfirmation cadence
remain unimplemented.

### Public discovery

- `GET /listings` returns paginated, currently published listings and supports
  purpose, property type, location, locality, bedrooms, price range, and
  newest/price sorting filters.
- `GET /listings/:slug` returns one currently published listing, including a
  nullable `seller` reference with only the public profile's `username` and
  `fullName`. A missing profile produces `seller: null`; seller IDs, contacts,
  storage keys and verification evidence are not included. The nullable
  `details` object contains availability date, deposit, maintenance and
  brokerage information, plus PG price basis, sharing capacity and meal
  options. It exposes only these approved fields; tenant preferences, RERA
  registration numbers and other draft details are excluded. The list-summary
  contract is unchanged. This additive detail-contract change requires the
  updated API and shared contracts to be deployed with the web client; no
  database migration is needed.

Public reads omit seller contact information, exact address, location
coordinates and private evidence. Listings that are not PUBLISHED, are
deleted or expired, or belong to an inactive seller are excluded. The
customer-facing discovery, alert delivery and viewing-request UI remain
separate work.

The web app now has public detail and seller-profile routes, with server-side
metadata and a client gallery. Listing detail renders supplied availability,
rental-cost and PG details without exposing tenant preferences or other
private draft details. Current verification statuses are not exposed and the
web app does not infer them from publication.

### Saved listings

- `GET /saved-listings` returns the authenticated user's saved listings,
  paginated newest-save-first. Listing data uses the public summary contract;
  unpublished, deleted, expired and inactive-seller listings are omitted.
- `POST /saved-listings` accepts `{ "listingId": "<uuid>" }` and saves a
  currently public listing. Repeating the request does not create duplicates
  or change the original saved timestamp.
- `DELETE /saved-listings/:listingId` removes only the current user's saved
  record and returns `204`; removing an absent record is also successful.
- Saved-search alerts are handled by the separate saved-search endpoints below;
  customer-facing web status is tracked in the
  [web UI plan](./web-ui-plan.md#feature-status).

### Saved searches

- `GET /saved-searches` returns the authenticated user's searches, newest
  first, with `page` (default `1`) and `pageSize` (default `20`, maximum `50`).
- `POST /saved-searches` accepts `{ "criteria": { ...filters } }`.
  Criteria use the public listing filters for purpose, property type, country,
  state, city, locality, minimum/maximum price and area, bedrooms and sorting.
  At least one filter other than sorting is required; ranges are validated.
  `alertFrequency` may be `OFF`, `DAILY` or `WEEKLY`; it defaults to `OFF`.
- `PATCH /saved-searches/:id` accepts `criteria`, `alertFrequency`, or both for
  a search owned by the current user. A search owned by another user is
  returned as not found. Changing criteria or frequency restarts the alert
  interval; at least one field is required.
- `DELETE /saved-searches/:id` removes only a matching search owned by the
  current user and returns `204`; removing an absent or unowned search is also
  successful.
- Reads and writes are audited transactionally. The worker sends email digests
  only to active accounts with verified email, every rolling 24 hours for
  `DAILY` or 7 days for `WEEKLY`. Digests include up to 10 newly published,
  currently public listings; no historical matches are sent when a frequency
  is enabled. Delivery uses the transactional outbox and requires the worker's
  `RESEND_API_KEY` and `EMAIL_FROM` configuration. Customer-facing web status
  is tracked in the [web UI plan](./web-ui-plan.md#feature-status). Apply the
  saved-search-alerts database migration before deploying the updated API and
  worker.

### Viewing requests

- `POST /listings/:id/viewing-requests` requires an authenticated customer and
  accepts 1–3 ISO timestamp intervals. Each interval must start in the future
  and end within 30 days of submission. The listing must be currently
  published and available; sellers cannot request a viewing for their own
  listing.
- The API stores the request and its audit record transactionally. A request
  starts as `REQUESTED`; it is not a reservation or guarantee, and the API
  does not accept a deposit.
- `GET /viewing-requests/me` lists only the authenticated customer's requests.
  `GET /seller/viewing-requests` lists only the current owner's/dealer's
  requests. Both routes are paginated and omit customer contact details.
- `PATCH /seller/viewing-requests/:id` lets the listing owner confirm or
  decline a `REQUESTED` item. Decisions are owner-scoped, audited, and cannot
  change a request that has already been decided.
- `PATCH /viewing-requests/:id/status` lets the owning customer cancel a
  `REQUESTED` or `CONFIRMED` request, or mark a `CONFIRMED` viewing completed.
  Customer actions are ownership-scoped and audited; other status transitions
  return a conflict.
- Request creation notifies the seller, seller decisions notify the customer,
  and customer cancellation/completion notify the seller. Email notifications
  and outbox events are committed with each change; messages include the listing
  title and status only, not customer contact details or requested time windows.
  Delivery uses the worker's existing Resend configuration and idempotency
  handling.

### Enquiries and contact reveal

- `POST /listings/:slug/enquiries` accepts a customer's name, E.164 phone,
  optional email/message, `consent: true`, and the version identifier of the
  contact-consent notice shown to them. `marketingOptIn` is separate and
  defaults to `false`. Authentication is optional; authenticated customers are
  associated with their account.
- The API records the enquiry, consent timestamp/version, marketing choice and
  contact-reveal timestamp in one transaction, then returns the seller's
  verified phone number, display name and WhatsApp link. Contact data is not
  returned before the enquiry and consent are stored. The listing must still be
  published and unexpired, and its seller must be active with a verified
  E.164 phone number. Customers cannot enquire about their own listing.
- The route is throttled to five submissions per minute per IP. Per-IP
  throttles share Redis storage outside local development and tests.
- A phone may create at most five enquiries in a rolling 24-hour window.
  Repeating an enquiry for the same listing and phone within 24 hours returns
  the original enquiry response without creating another lead, audit event,
  notification or outbox event. PostgreSQL advisory locks serialize checks
  across API instances.
- `GET /seller/enquiries` returns the authenticated owner's/dealer's
  paginated enquiries and customer contact details. `PATCH
/seller/enquiries/:id/status` lets that seller set `CONTACTED`,
  `VIEWING_ARRANGED`, `CLOSED` or `SPAM`. Both endpoints are scoped to the
  current seller; viewing lead details and status changes are audited.
- Enquiry creation also persists an `ENQUIRY_RECEIVED` email notification and
  its outbox event in the same database transaction. The worker sends a
  minimal email containing the public listing title only; customer contact
  details and message text are not included. Failed deliveries are retried by
  the outbox/pg-boss workflow. Resend uses the notification ID as an
  idempotency key, and notification status is recorded as `SENT` or `FAILED`.
- Enquiry and seller lead responses use `Cache-Control: no-store`; audit
  metadata does not contain customer contact details or message text.

CAPTCHA, saved enquiries and customer-facing UI are not implemented. Consent
copy/version approval, retention and deletion policy, and real-data launch
gates still require legal/privacy review.

## Testing and release notes

Build the workspace before running API tests; they resolve API imports against
`dist`. Unit/HTTP tests mock external services. Opt-in PostgreSQL integration
tests must use a disposable database with all migrations applied; follow the
environment-variable instructions in the relevant test files before enabling
them. Do not run these tests against production or shared data.

`pnpm --filter api test` automatically provisions a disposable local integration
database before running the full suite. Unless all ten integration URLs are
already configured, the runner derives a loopback test database from
`API_TEST_DATABASE_URL` or the root `.env` `DATABASE_URL` (for example
`property_portal_api_test`), drops and recreates it, applies all checked-in
migrations, runs Jest with all ten `*_INTEGRATION_DATABASE_URL` variables
pointed at that database, and removes the database afterward. It refuses
`NODE_ENV=production`, non-loopback hosts and partial explicit integration
configuration. `pnpm --filter api test:unit` runs only unit/HTTP suites; the 23
integration suites skip when no integration URLs are set. An explicitly
configured CI environment may set all ten integration URLs to its own disposable
database; the runner then uses them without creating or dropping a database.

The ten integration variables are `ADMIN_AUTH_INTEGRATION_DATABASE_URL`,
`DEMO_SEED_INTEGRATION_DATABASE_URL`, `ENQUIRY_INTEGRATION_DATABASE_URL`,
`GOODS_DRAFT_INTEGRATION_DATABASE_URL`,
`LISTING_DRAFT_INTEGRATION_DATABASE_URL`,
`LISTING_LIFECYCLE_INTEGRATION_DATABASE_URL`,
`PHONE_OTP_INTEGRATION_DATABASE_URL`, `REVIEWS_INTEGRATION_DATABASE_URL`,
`SERVICE_ENQUIRIES_INTEGRATION_DATABASE_URL` and
`SERVICES_INTEGRATION_DATABASE_URL`. Verification-document, admin scope and
session tests share `ADMIN_AUTH_INTEGRATION_DATABASE_URL`; phone verification
uses `PHONE_OTP_INTEGRATION_DATABASE_URL`; listing drafts use
`LISTING_DRAFT_INTEGRATION_DATABASE_URL`; listing lifecycle uses
`LISTING_LIFECYCLE_INTEGRATION_DATABASE_URL`; enquiry tests use
`ENQUIRY_INTEGRATION_DATABASE_URL`. Database fixtures and transaction behavior
differ by suite; verify the test source before running against any
non-disposable database.

Validation run (2026-12-16): a newly created disposable PostgreSQL database
accepted all four migrations (`prisma migrate deploy`), and with all ten
integration variables set to that database the full API run passed **57 suites
and 234 tests** (including all 23 opt-in integration suites, 0 skipped). Without
the integration variables, 34 unit/HTTP suites (205 tests) pass and 23 integration
suites are skipped. Revalidation also passed workspace `pnpm lint`,
`pnpm check-types` and a forced production build; worker tests passed 19/19,
and `packages/db` plus `packages/api-client` tests passed 20/20. The current
checkout has no web test suite; the former web tests were removed in commit
`7aa8aaf`. These local runs mock or omit live Meta WhatsApp, Resend, S3 and
Redis services and do not replace configured-environment or browser acceptance
validation.

Before any real-data release, complete legal/privacy review, consent and
retention policies, consent withdrawal, draft cancellation/deletion,
malware/file-content controls, actual-download auditing, shared abuse limits,
object/database reconciliation, and security and authorization testing.
