# Architecture

This document describes the current implementation. Product goals and scope
are summarized in the [PRD](./PRD.md), with detailed requirements in the
[feature documents](./README.md). The current database model and HTTP contract
are described in [Database](./DATABASE.md) and [API](./API.md).

## System overview

The application is a pnpm/Turborepo monorepo built as a modular monolith:

```text
Browser
  └── apps/web (Next.js)
        └── apps/api (NestJS, REST /api/v1)
              └── packages/db (Prisma) ── PostgreSQL + PostGIS
                    └── apps/worker (pg-boss outbox dispatcher)

apps/api and apps/web share:
  packages/contracts (Zod request/response contracts)
  packages/api-client (typed fetch client)
```

The API owns authentication, authorization, validation and domain operations.
The web app reaches it through server-only feature methods and Next.js server
actions; browser components never receive the API origin or call the API
directly. Those methods use the typed `@repo/api-client` and shared Zod
contracts. The server integration forwards HttpOnly session cookies and keeps
API responses and credentials on the server boundary. `packages/contracts`
defines request and response shapes used by both applications. `packages/db`
owns the Prisma schema, generated client, migrations and database helpers.

The worker dispatches committed `OutboxEvent` records into PostgreSQL-backed
pg-boss queues and invokes registered event handlers. Domain writes can append
outbox events using the same Prisma transaction, avoiding a split commit
between a database write and event creation. Delivery is at least once; event
handlers must be idempotent. Retries use backoff and eventually move jobs to a
dead-letter queue. Enquiry creation records a seller email notification and
outbox event transactionally; the worker sends it through Resend without
including customer contact details or message text. The worker also checks
opted-in saved searches every minute, queues digests for newly published
public listings, and sends them through the same email/outbox pipeline.
Goods enquiries use separate persistence, an API and email handler, with a
dedicated seller inbox. Goods phone reveal and lead handling remain unvalidated;
real-data release is subject to privacy and retention approval.

The public contact form submits through a feature-owned server action to a
rate-limited API endpoint. When explicitly enabled after the privacy/legal
gate, the API sends an escaped HTML and plain-text message synchronously to
one configured admin inbox via Resend, with the visitor's email as reply-to.
The API does not store or queue contact messages; provider acceptance is not
proof of inbox delivery, and timeouts can leave the outcome uncertain.

## Web UI foundation

The web app uses Tailwind CSS v4 and the installed shadcn/ui `base-nova`
components backed by Base UI. Its soft neutral and forest-green palette,
semantic light/dark tokens, and Geist Sans / Geist Mono font variables live in
`apps/web/src/app/globals.css` and `apps/web/src/app/layout.tsx`. Pages use
these shared tokens and existing component variants rather than
feature-specific palettes. See the [design system](./design-system.md) for
visual conventions.
Authentication uses a shared centered Card shell and Alert feedback. Public
discovery uses the same theme with standard cards, badges and state components.
Public listing-detail and seller-profile pages load HTML and metadata on the
server through `@repo/api-client` with non-cached, unauthenticated reads.
Their JSON-LD structured data uses only public listing/profile contract fields
and never embeds exact addresses or signed gallery URLs.
The public image gallery uses React Query to refresh its 60-second signed URLs
while mounted, without persistent caching or image-optimizer caching.
Client-driven property search and authentication requests call feature-owned
server actions, which invoke the same server-only API client. `API_BASE_URL` is
configured only in the web server environment and identifies the API origin;
the integration appends `/api/v1`. Browser session refresh, login and logout
share a Web Locks session lock to prevent tabs from rotating the same refresh
cookie concurrently. The web server signs the forwarded client IP with
`AUTH_PROXY_SECRET`; the API validates that signature before using the address
for rate limiting. Configure the same independently generated 32+ byte secret
in the web and API server environments. The web app loads the repository-root
`.env` as a fallback after its own Next.js environment files; process and
web-local values take precedence. Restart the web server after changes.
Public discovery serves Punjab and currently defaults to Pathankot. The initial
launch target is Pathankot only. Search and saved-search forms offer Indian
state and dependent city options from `country-state-city`, with
product-managed localities scoped to the selected country, state and city.
State and city filters are shareable in discovery URLs, and changing a state
clears the dependent city and locality. The development catalog contains 39
active Pathankot localities; this does not imply complete Punjab-wide locality
coverage or verified inventory across the state. Locality coverage for other
cities is a future expansion rather than a Pathankot launch gate, and
district-level browsing is outside the approved scope.
Goods and service search forms use React Hook Form with shared controls and
nuqs URL state. Apply/Clear push history entries, reset pagination and use
non-shallow navigation to refresh server-rendered results; back/forward restore
the applied form values. Goods preserve explicit empty locations separately
from the Pathankot launch defaults. Optional goods `q` searches title or
description by a bounded, case-insensitive literal substring in the API.
The public root is a localized editorial landing page owned by
`features/public-information`; the full property discovery screen lives at
`/listings`. The home search passes purpose, property type and locality with
the Pathankot defaults in the URL. Legacy root URLs containing discovery
criteria redirect to `/listings` without normalizing away validation inputs
or explicit empty locations. Home carousels read current public inventory
through feature-owned server actions, with independent loading, empty and
retry states for properties, goods and services. The goods carousel reuses
the server-only public goods API through a typed action envelope; goods never
enter property-search results. Featured does not mean sponsored or endorsed.
Shared local SVG placeholders are visibly labeled as illustrations, not actual
property/item/service photos, and use the semantic theme tokens. Homepage,
search cards and detail pages reuse `components/marketplace/placeholder-image`.
The current property summaries and public goods/service contracts carry no
photo URLs. Property cards request gallery previews only near the viewport,
sharing the detail gallery's cache, server action, refresh policy and
cover-first ordering. Eligible photos take precedence over artwork. Detail
galleries use artwork for successful empty results or failed individual images,
with explicit no-photo/failure messages and the existing API-error/retry behavior.
Previews preserve loading/error feedback and pause fetching when offscreen.
The `/about` page uses labeled draft company content; `/team` and homepage
testimonials use conspicuously labeled examples pending approved real content.
The shared public header centers Home/Properties/Goods/Services in a balanced
desktop grid, with brand and session controls in equal-width outer tracks.
Mobile visitor/account menus include Home alongside the discovery links.
Shared primitives and React Hook Form controls remain under
`apps/web/src/components`; domain-specific composition stays under
`apps/web/src/features`, with thin route entrypoints under `apps/web/src/app`.
The shared shadcn/Base UI toaster reports successful React Query mutations
and locale changes without replacing feature-specific confirmations. Automatic
admin session restoration opts out of mutation success notifications.
Public and account routes are grouped under `apps/web/src/app/(site)`; future
role-specific areas should use matching route groups such as `(owner)`,
`(service-provider)` or `(admin)` rather than placing role logic into shared
feature folders.
Signed-in account and seller pages use the separate
`apps/web/src/app/(protected)` route group. It provides the shared shadcn
sidebar shell, active route navigation, a session-backed user menu at the
bottom of the sidebar and a compact workspace header. Sidebar links are grouped
by account, customer activity, property listings and leads, goods, and provider
services. Admin navigation is grouped by support, moderation type, catalog
settings, and active grants while preserving grant-aware visibility; public
marketplace and authentication routes remain under `(site)`. Login returns to
`/dashboard`, which links to implemented account and seller workflows without
displaying sample marketplace metrics or records. Route UI remains a
convenience; the API continues to enforce session and capability permissions.
Protected account, seller and admin pages use the full available workspace
width rather than the public `container` constraint. Both protected shells
compose the same `WorkspaceHeader`, retaining their own session and role
controls. Feature introductions use `WorkspacePageHeader` for consistent
typography, dividers and responsive action placement. The workspace label is
plain text and the feature header owns the page `h1`. Admin profile and shared
password forms no longer cap the main panel width; descriptions, dialogs and
recoverable state cards may retain readable maximum widths. Next.js Proxy checks for
access or refresh cookie presence on protected routes and redirects signed-out
visitors to `/login` or `/admin/login`; it excludes public and sign-in pages.
This is an optimistic route gate, not session validation or authorization.
The account shell also redirects after an API session check returns 401.
Successful sign-out clears React Query state and replaces the route with the
appropriate sign-in page. API failures retain the session UI and show an error.
The admin shell reuses the shared theme and locale controls and shows avatar
menus in its header and sidebar footer. Identity comes from the existing
admin-only session renewal response; credentials are never exposed.
Its user menu links to the protected `/admin/profile` and
`/admin/change-password` pages and sign out. The admin profile uses the shared
profile API and editor; administrator accounts remain unable to activate seller
capabilities. Admin password changes authenticate through the current admin
session, preserve it, and revoke other sessions and outstanding reset links.
Settings reuse the current language and theme controls and link to profile and
privacy-request workflows. The password-change form uses an authenticated
server action and preserves the current session while revoking other sessions
and outstanding reset links.
Both route groups render the shared localized site footer. Its Privacy Policy
and Terms and Conditions links lead to public placeholder pages; approved
policy content remains subject to legal and privacy review before public launch
with personal data.
The account feature owns `/account`, profile actions and capability selection.
It validates mutations with shared profile contracts and calls the profile API
through the server-only client; the browser never sends profile requests to the
API host directly.
The shared site header and public surfaces use compact shadcn/Card patterns:
neutral canvas and surface tokens, clear borders, restrained elevation and
consistent spacing. The header's language switcher validates the chosen locale
server-side and updates the same locale cookie used by profile saves; changing
the header control does not update the stored profile preference. Feature
screens should use the shared design system and avoid unsupported decorative
surfaces.
Public discovery navigation links to property, goods and service listings from
the desktop public and protected workspace headers (before the language switcher)
and responsive below-desktop visitor/account menus. The shared footer also
links to goods discovery.

## API composition

`apps/api/src/app.module.ts` composes the authentication, admin, profile,
verification, listing and provider-services modules with database
infrastructure. The application
uses:

- The global `/api/v1` prefix.
- A success-envelope interceptor and a Problem Details exception filter.
- Repositories use typed, transport-neutral application errors for expected
  domain failures; the global filter maps their codes to HTTP statuses and the
  existing error response contract.
- Zod request validation and shared response schemas.
- Structured request logging with generated request IDs and sensitive-header
  redaction.
- Helmet, cookie parsing and credentialed CORS configured by `WEB_ORIGIN`.
- Swagger UI at `/api/v1/docs` and its JSON document at
  `/api/v1/docs-json`.

The API reads its environment from `apps/.env` or its process environment;
the root `.env` is not automatically loaded by the API. Cookie-authenticated
local testing should use the same host for the web app and API.

## Authentication and authorization

Regular user sessions use HTTP-only cookies and access/refresh token routes.
Refresh token rotation retains a stable database session ID, and access tokens
are checked against the live session on every request. Database time determines
session expiry; regular sessions have a 30-day idle and absolute limit, while
admin sessions have a 24-hour idle limit and 30-day absolute limit. Admin web
pages renew active sessions through an admin-only server action and can resume
a session after the short-lived access cookie expires. Applying the
session-lifetime migration signs out existing sessions.
Admin authentication is a separate password and email-code session flow. Admin operations
check active grants and resource location scope in database queries or
mutations; the caller's grant-introspection endpoint is informational and is
not itself an authorization decision. Writes and sensitive reads use
transactional audit records where implemented.

Per-IP limits use Redis-backed shared storage outside local development and
tests; startup requires `REDIS_URL` and verifies the connection. Local
development and tests without Redis use Nest's process-local storage. The API
trusts forwarded client addresses only from the explicit proxy allowlist in
`TRUSTED_PROXIES`; when unset, forwarded headers are not trusted. See
[Admin authentication and permissions](./API.md#admin-authentication-and-permissions)
for session and permission details.

## Background processing

The worker requires `DATABASE_URL`, polls pending outbox rows and dispatches
events to pg-boss. It also scans published and paused property and goods
listings for expired lifetimes and records each expiry with an audit event.
Goods use a 90-day lifetime and public reads reject expired goods independently
of the worker. All four checked-in migrations applied cleanly and the goods/API
integration suites passed locally on a fresh disposable database on 2026-12-16;
target deployment and configured-worker validation remain required. Add a handler in
`apps/worker/src/handlers.ts` before producing a new event type. A missing
handler is treated as a failed event and is retried; it is not silently
discarded.

## Listing images

Listing drafts support bounded image uploads to a private S3 bucket through a
reusable S3 storage service. The API decodes, resizes and re-encodes images
before storing them; `ListingImage` retains the object key, dimensions, order
and cover selection. Only the draft owner can manage images. Scoped moderators
can inspect review galleries, and public gallery access is restricted to
currently eligible published listings. Gallery endpoints issue short-lived S3
read URLs; no new database table is introduced. See
[Listing images](./API.md#listing-images) for endpoints, configuration and
remaining operational safeguards. Verification evidence retains its separate,
synthetic-only workflow.

The seller workspace supports private draft-photo upload, listing and cover
selection through the same authenticated API boundary. Authority evidence
uploads remain unavailable in the web UI while real-document safeguards are
gated. Listing drafts, submitted listings, lifecycle management and duplicate
appeals have separate seller routes, with server-side status filtering through
feature-owned actions. Submission, availability confirmation, pause/close and
expired renewal remain available only in the relevant listing workflow.
Renewal returns a listing to draft; publication remains moderator-controlled.

## Listing lifecycle

Admin approval starts the configured listing lifetime and records the initial
availability confirmation. Sellers can pause a published listing, confirm
availability to resume it, close it as sold/rented/leased according to its
purpose, or renew an expired listing back to draft for resubmission and
moderation. Seller changes and background expiry transitions are audited
transactionally. `LISTING_LIFETIME_DAYS` defaults to 90 and accepts 60–90 days;
the worker expiry scan defaults to once per minute.

## Goods marketplace foundation

The goods module exposes a code-defined, versioned category catalog and
authenticated owner/dealer draft endpoints. Drafts use a separate
`GoodsListing` model; mutations are audited, and category-specific attributes
and sale/rental offers are validated on both writes and reads. Seller submission
requires a verified phone and moves a complete draft to `PENDING_REVIEW`; the
transition is audited. Category administration and photos remain pending.
Consented phone reveal is present in source and passed local PostgreSQL/API
integration validation on 2026-12-16, but still needs browser validation and
privacy approval. Apply the checked-in migrations and regenerate the Prisma
client before deploying; target-environment validation remains outstanding.
Goods publication has scoped admin queue/decision APIs and isolated public
search/detail APIs. Publication rechecks the seller's active account, profile,
verified email and phone, and owner/dealer capability. Public reads exclude
listings whose seller no longer meets those requirements. Public responses contain category details, the sale/rental
offer, coarse location and a public seller summary; private phone, document and
photo data are not exposed. Moderation and public discovery passed local
PostgreSQL/API integration validation on 2026-12-16; authenticated browser
validation remains outstanding.
Goods discovery validates price and vehicle-year ranges and supports
case-insensitive exact make/brand, condition, vehicle-model and power-type
matching, plus rental-period filtering. The API also supports an inclusive
maximum vehicle mileage, excluding listings without mileage. Vehicle filters
are limited to vehicle categories, and rental period cannot be combined with
sale offers. Listed rental rates are not normalized by period. Web filters and
pagination are reflected in the public URL. State and city filters use
searchable `country-state-city` comboboxes and default to Punjab and Pathankot,
with all-state and all-city options; the web also exposes the
category-specific filters.
Public goods details render only the category-specific fields supplied by the
validated contract, and distinguish asking prices, rental rates and optional
rental deposits. Search cards also show the supplied condition and
category-specific fields, with asking-price or rental-rate labels.
Goods search and detail pages have localized loading and retry states; invalid
item IDs and API 404 responses show a separate unavailable-item page. Other
failures propagate to the error boundary.
The separate `/admin/goods-duplicates` queue compares pending goods against
pending, published and paused goods in the same city, category and offer type
using normalized exact or similar titles. Grant-scoped moderators record an audited
assessment against both listing revisions and timestamps. The queue is
advisory: it does not change statuses, block publication or detect all
duplicates. Local PostgreSQL/API validation of the advisory queue passed on
2026-12-16; photo-based matching and browser validation remain pending.
The dedicated `/admin/goods` web queue uses feature-owned server actions and
the shared API contracts for grant-scoped review and reasoned rejection.
The protected web `/seller/goods` workspace uses feature-owned server actions
and the server-only API client for private draft management. The list, create
and edit screens use `/seller/goods`, `/seller/goods/new` and
`/seller/goods/:id` respectively. The separate `/seller/goods/reviews` screen
lists the seller's submitted items and rejection reasons. Rejected goods can
return to draft for editing; the transition is seller-scoped and audited, and
publication requires resubmission and moderation. A separate
`/seller/goods/listings` screen manages published and paused goods and records
seller-reported sold/rented outcomes. The API locks the seller and owned item,
checks transitions and offer type, rechecks publication eligibility on resume,
and writes an audit record in the same transaction. Paused, closed and expired
goods are excluded from public reads. Expired goods can return to draft for
resubmission. Goods photos remain pending. Migration, API, authenticated
browser, accessibility and responsive validation remain outstanding.

## Provider services

Providers manage only their own service drafts through
`/api/v1/provider/services`; create, edit, submit and archive operations are
audited. Submission requires an active category and service area, plus current
verified identity. Admins manage categories with global `CONFIGURATION`
permission and review submissions with scoped `LISTING_MODERATION` permission.
City-scoped moderation requires every service-area locality to match the
grant's city; a service spanning cities requires a global moderation grant.
Public discovery returns only published services with active categories,
localities, providers and current identity verification. Rejection reasons are
stored in the service audit record and shown only to the owning provider.

Public service detail uses the existing service UUID because the model has no
slug. Authenticated customers submit service enquiries with explicit,
versioned consent to share their profile name when available and verified
contact details.
Enquiries, consent timestamps, audit records, provider notifications and outbox
events are persisted transactionally. Providers can read only their own
consented leads; contact fields are limited to verified email/phone, reads are
audited and responses are not cacheable. The consolidated
`20261214132207_app_schema` migration includes the consent-bearing
`ServiceEnquiry` model. The web app now provides public `/services` discovery
with category and locality URL
filters, UUID detail pages and consented service enquiries. Providers manage
their own service drafts at `/provider/services` and read consented leads at
`/provider/service-enquiries`. The provider services page uses a paginated
table, large create/edit dialogs, a detail dialog and archive confirmation;
editing remains limited to drafts and rejected services. Service forms use
shared contracts and React Hook Form. `/provider/onboarding` displays the
authenticated provider's capability and identity-verification records without
accepting evidence or approving verification. The API remains authoritative
for current identity eligibility; service photos are not supported.
`GET /api/v1/services/:serviceId/reviews` confirms that the service is public
and returns its paginated approved reviews and service-specific rating
aggregate.

## Saved listings

Authenticated users can save, list and remove their own listings through
`POST /api/v1/saved-listings`, `GET /api/v1/saved-listings` and
`DELETE /api/v1/saved-listings/:listingId`. Saving is idempotent. Saved-list
responses reuse the public listing summary and exclude listings that are no
longer published, unexpired and owned by an active seller. The existing
`SavedListing` model is used; no schema change is required.

## Saved searches

Authenticated users can create, list, update and delete their own saved search
criteria through `GET/POST /api/v1/saved-searches` and
`PATCH/DELETE /api/v1/saved-searches/:id`. Criteria reuse the public listing
search contract and require at least one filter. Reads and writes are audited
transactionally. Alerts default to `OFF`; users may opt into daily or weekly
email digests. The worker processes only newly published listings that remain
public and eligible, and queues delivery with the transactional outbox.
Changing search criteria or alert frequency resets its digest window. Apply
the saved-search-alerts migration before deploying the updated API and worker.

## Viewing requests

Authenticated customers can request up to three future viewing windows within
30 days through `POST /api/v1/listings/:id/viewing-requests` and track their
requests through `GET /api/v1/viewing-requests/me`. Owners and dealers can list
requests for their listings and confirm or decline a pending request through
`GET /api/v1/seller/viewing-requests` and
`PATCH /api/v1/seller/viewing-requests/:id`. Customers can cancel requested or
confirmed requests, or mark confirmed requests completed through
`PATCH /api/v1/viewing-requests/:id/status`. Changes are audited and queue
minimal email notifications through the transactional outbox. Requests are not
reservations; no deposits or customer contact details are exposed. The
existing `ViewingRequest`, `Notification` and `OutboxEvent` models are used
without a migration.
The Web app lets customers create and track requests from listing details and
lets sellers confirm or decline their own pending requests through
feature-owned server actions. Customer and seller request lists are invalidated
after create and status actions settle, reconciling ambiguous outcomes with the
server.

## Enquiries and contact reveal

Customers can submit a consented enquiry against a currently published listing
through `POST /api/v1/listings/:slug/enquiries`; authentication is optional.
The API stores the enquiry, consent and contact-reveal timestamps, then returns
the active seller's verified phone and WhatsApp link. Seller lead listing and
response-status updates are available through `GET /api/v1/seller/enquiries`
and `PATCH /api/v1/seller/enquiries/:id/status`, scoped to the authenticated
owner/dealer. Enquiry reads and mutations are audited transactionally. This
uses the existing `Enquiry` to `Listing` and seller/customer `User`
relationships; no new table is added. New enquiry email notifications use the
existing `Notification` and `OutboxEvent` records; the worker requires the
same `RESEND_API_KEY` and `EMAIL_FROM` configuration as API email delivery.
The Web seller workspace exposes the authenticated seller's enquiries and
response-status controls through feature-owned server actions.
PostgreSQL advisory locks enforce a five-per-phone rolling 24-hour limit and
24-hour duplicate suppression across API instances. CAPTCHA escalation
remains future work.

## Privacy requests

Authenticated customers can submit and view requests through
`POST /api/v1/privacy-requests` and `GET /api/v1/privacy-requests/me`.
Administrators with an active email-code session and global `USER_SUPPORT` grant can
list and update request status through `/api/v1/admin/privacy-requests`.
Request creation, queue reads and status updates are audited transactionally.
The existing `PrivacyRequest` model and `User` relationship are used; no
database relationship or migration is added. These endpoints track request
status only and do not execute data export, correction, deletion or consent
changes; those actions remain gated by approved privacy and retention policy.
The Web account area links to a privacy-request page for submitting a request
type and viewing the authenticated user's paginated statuses. Its server
actions use the shared API client and validate inputs against the contracts.
The admin web workspace provides a global-`USER_SUPPORT`-gated, paginated privacy
queue at `/admin/privacy-requests` with status filters and reason-required status updates. It displays
account identifiers and timestamps only and does not execute the requested
data operation. `/admin/support` lists non-admin accounts in a table and supports
reason-required suspension and reactivation via the existing audited API.
Pending accounts cannot be changed through these controls. Before enabling
status changes in any environment, apply the session-version migration and
deploy updated authentication code to every API instance.

## Admin dashboard metrics

`GET /api/v1/admin/dashboard` includes global non-admin user totals for
`USER_SUPPORT` and listing-city-scoped enquiry, spam and contact-reveal counts
for `LISTING_MODERATION`, alongside verification, listing-status, active
inventory, checked-seller and valid-enquiry counts. Checked sellers require
both `SELLER_VERIFICATION` and `LISTING_MODERATION`; each active owner/dealer
with a verified phone, a current verified identity and at least one current
published listing is counted once. Verification and listing locations are
independently checked against their matching grant scopes. Dealer-business
verification is not part of this measure. Active inventory matches public
listing eligibility: published, not expired or deleted, with an active,
non-deleted seller. Valid enquiries exclude those marked as spam; repeat
enquiries suppressed by the API do not create another record. Reads are
audited. The dashboard presents authorized counts as cards and charts without
inventing historical data; the displayed categories may overlap. These use existing `User`, `Listing` and `Enquiry` records; no table
or relationship is added. See
[Dashboard and user support](./API.md#dashboard-and-user-support).

The admin web workspace provides `/admin/listings` to moderators with an
active `LISTING_MODERATION` grant. It uses server actions and the server-only
API client for the paginated queue, scoped detail and signed-photo reads, and
start-review, approve and reasoned-reject actions. The API remains authoritative
for resource scope and publication prerequisites; the UI does not expose seller
contact details or verification documents. Punjabi, English and Hindi messages
are provided. The review shows explicit decision confirmation, refreshed
signed photos can recover from display failures, and empty queue pages remain
navigable. The queue presents its listing data in a paginated table. Runtime
and authenticated browser validation remain outstanding.

## Reports and review moderation

Authenticated moderators can list and resolve reports through
`GET /api/v1/admin/reports` and `POST /api/v1/admin/reports/:id/resolve`, and
list or change review status through `GET /api/v1/admin/reviews` and
`PATCH /api/v1/admin/reviews/:id/status`. Listing-linked records use city
scope; other targets require a global moderation grant. Decisions and queue
reads are audited, and report resolution does not automatically alter its
target. Visitors and customers can submit duplicate-listing reports through
`POST /api/v1/listings/:id/duplicate-reports`; the report and audit entry are
created transactionally. Reviews use the existing `Review` model and
`ServiceEnquiry`/`Enquiry` records for eligibility; no separate review table
is added. Customers can review `USER`, `LISTING` and `SERVICE` targets only
after a matching recorded enquiry.
Database uniqueness enforces one review per customer and target. Submissions
start pending, while public profile review reads include only approved records
and calculate their aggregate count and average from that approved set.
Public listing and service review reads return only approved reviews for
currently public targets; each target's pagination and rating aggregate is
scoped to that listing or service.
The public listing detail page submits duplicate reports through a validated
feature-owned server action and server-only API client. The optional description
is retained on request errors and the interface does not claim that reporting
automatically removes a listing. The web `/admin/moderation/reports` and
`/admin/moderation/reviews` routes provide separate grant-aware, paginated
tables with status filters and reason-required decisions through validated
feature-owned server actions and the server-only API client. The API remains
authoritative for scope and transitions; report resolution does not change the
reported target. Listing and service detail pages support review submission
and public review reads; profile pages show approved reviews across contexts
and provide `USER`-context review submission by username. The API enforces a
matching property or consented service enquiry, prevents self-review, and keeps
new reviews pending moderation. Local PostgreSQL/API integration validation
passed on 2026-12-16; authenticated browser and responsive validation of the
moderation workspace remain outstanding.

## Duplicate review and appeals

Existing duplicate candidates can be reviewed by moderators through
`/api/v1/admin/listing-duplicate-candidates`, and the selected duplicate
listing is rejected only after human review. Published listings first return
to pending moderation; listing approval blocks unresolved candidates. Sellers
can inspect their own decisions and submit appeals through
`POST /api/v1/listings/:id/duplicate-appeals`; moderators manage appeals under
`/api/v1/admin/listing-duplicate-appeals`. An overturned appeal returns the
listing to moderation, not publication. Both listings must be within the
moderator's grant scope; reads and writes are audited. `ListingDuplicateAppeal`
references the candidate, listing, seller and reviewer, and
`ListingDuplicateCandidate.rejectedListingId` identifies the affected member
of its canonical pair. Apply the migration before using these routes.
Listing submission generates bounded duplicate candidates transactionally
using location, property type and purpose, normalized title/description,
area and listing-image perceptual hashes. The score and matched signals only
prioritize moderator review; they never make a listing decision. Material
draft edits and photo changes advance matching revisions; resubmission creates
new pending generations for changed, previously reviewed pairs. Pending pairs
and historical decisions and appeals remain intact, and stale signals are
identified in the moderator queue. Pending appeals block regeneration for
their pair; a previously rejected duplicate returns to moderation when its
new review starts, and superseded decisions cannot receive new appeals. The
generation and revision migrations and a regenerated Prisma client are
required; existing drafts with reviewed pairs receive a conservative revision
bump. Local PostgreSQL/API validation passed on 2026-12-16; threshold
calibration against reviewed local inventory remains outstanding. Customer
duplicate reporting is
implemented separately.
The web `/admin/duplicates/candidates` and `/admin/duplicates/appeals` routes
provide separate paginated tables, pair-scoped comparisons with signed photos,
and moderator decisions through server actions using shared contracts. Both
comparison endpoints independently enforce scope for both listings and audit
reads, including for soft-deleted listings. The API enforces decision
eligibility. Local PostgreSQL/API validation passed on 2026-12-16; browser
validation remains outstanding.

The admin `/admin/services` workspace provides a paginated service queue table
and a detail dialog with scoped provider, category, price, description and
service-area data. Moderators can publish or reject a service with a required
rejection reason; the API authorizes and records each decision. Catalog
configuration is available through separate `/admin/configuration/property-types`,
`/admin/configuration/localities` and
`/admin/configuration/service-categories` pages. Each catalog uses a paginated
table and large create/edit dialogs. Catalog records are deactivated, not
deleted, and deactivation requires confirmation. Configuration grants and
locality scope remain enforced by the API.

## Development topology

The local web app defaults to `http://localhost:3000`; the API defaults to
`http://localhost:3001`. PostgreSQL with PostGIS is required. The root README
documents local setup and validation commands.

The Swagger UI and OpenAPI JSON are exposed wherever the API runs. Restrict
access at the deployment boundary before exposing the service publicly.
Verification document workflows are disabled by default and limited to
synthetic development/test use.
