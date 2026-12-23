# Database

The database is PostgreSQL with the PostGIS extension. The Prisma schema at
[`packages/db/prisma/schema.prisma`](../packages/db/prisma/schema.prisma) is the
source of truth for the generated client and current model. Checked-in
migrations in `packages/db/prisma/migrations/` define the deployed schema
history; update the schema and create a migration together when changing the
data model.

## Domain model

The schema groups records around these areas:

- **Accounts and access:** `User`, `UserRole`, `UserProfile`, admin access
  scopes and invitations.
- **Seller trust:** `UserVerification`, `VerificationDocument` and
  `ListingAuthorization` represent identity/business verification and
  listing-specific authority evidence.
- **Catalog and listings:** `Locality`, `PropertyType`,
  `PropertyTypePurpose`, `Listing`, `PropertyDetails`, `ServiceCategory`,
  `Service`, listing images, features, duplicate-review candidates and seller
  appeals.
- **Goods drafts:** `GoodsListing` is separate from property and service
  listings and refers to its seller and optional locality.
- **Customer activity:** listing and service enquiries, listing views, saved
  listings/searches, viewing requests and reviews.
- **Operations and compliance:** privacy requests, reports, notifications,
  audit logs, outbox events and idempotency keys.
- **Authentication support:** admin email-code challenges, refresh tokens,
  admin login limits and authentication tokens. Manual phone verification
  requests are tracked separately in `PhoneVerificationRequest`.
- **Commercial models:** plans, subscriptions, promotions, payments and
  refunds are represented in the schema; their presence does not mean the
  corresponding customer-facing workflows are implemented.

`ListingImage` holds listing-photo keys, display order, cover status,
dimensions and a perceptual hash used for duplicate-candidate matching. Image
bytes are stored in the configured private S3 bucket, not in PostgreSQL; hashes
are internal matching data and are not exposed by gallery responses. See
[Listing images](./API.md#listing-images) for access and reconciliation
behavior.

The Prisma schema also defines the status and category enums used by these
models. Cross-field invariants that Prisma cannot express are enforced by SQL
constraints or application logic; see the schema's comments and the relevant
API documentation.

## Data ownership and lifecycle

Listings reference the configured property-type and locality catalogs and
store property-specific details separately. Seller drafts are private to their
owner; deletion is soft deletion. Publication and moderation use explicit
listing status transitions, including `UNDER_REVIEW` (included in the
consolidated `20261214132207_app_schema` migration). Verification and
listing-authority review records are separate so that identity verification is
not conflated with permission to advertise a particular property.

`GoodsListing` supports private drafts, moderated publication, and 90-day
listing expiry (included in `20261214132207_app_schema`). The API
validates versioned category details and offers, and records mutations in the
audit log. Deletion is soft. The consolidated migration and the goods
PostgreSQL/API integration suites passed locally on a fresh disposable database
on 2026-12-16; configured-environment and browser validation remain.

Provider services reference their provider account and service category.
Their service-area locality UUIDs are stored in the `service_area` JSONB value
and validated against active `Locality` records by the API; no locality
foreign-key relationship or migration is added. Service publication requires
current verified identity and admin moderation. Rejection reasons are retained
in the service's audit record rather than exposed through a separate field.

`ServiceEnquiry` records the customer, service and provider, the consent
timestamp and notice version, and an optional message. The provider relation
scopes lead reads; consent must be true, and customer contact values are read
from the account only when verified. Service-enquiry creation, audit and
notification/outbox records are committed together.

`Review` uses its context type and ID to identify a user, listing or service
target. The reviewer/context-type/context-ID unique index enforces one review
per customer and target; API logic verifies a matching recorded enquiry and
sets the corresponding nullable listing/service relation. SQL checks enforce
the rating range, prevent self-reviews and keep the context ID aligned with its
target relation. Only approved reviews contribute to public profile counts and
averages.

Duplicate candidates identify the rejected member of the listing pair when
human review confirms a duplicate. `ListingDuplicateAppeal` links the decision,
affected listing, seller and reviewer; only one pending appeal per candidate
is permitted. Existing candidate decisions without a rejected listing cannot
be appealed through this workflow.

`SavedSearch` stores a user's validated public-listing criteria as JSONB, with
an `AlertFrequency` that defaults to `OFF`, a digest-window checkpoint and an
optional last-notified timestamp. The worker advances the checkpoint even
when no listings match, and updates the last-notified timestamp only after
successful email delivery. The `SavedSearch` model and alert fields are
included in `20261214132207_app_schema`; ensure target environments have the
current migrations applied before deploying the updated API and worker.

Sensitive actions are audited. Outbox events are persisted in the same
transaction as the domain write that emits them, then dispatched by the
[worker](./ARCHITECTURE.md#background-processing). File bytes for the
synthetic verification-document foundation are held in private object storage;
the database stores document metadata and references, not the file content.

## Migrations and local database commands

Current checked-in migrations in `packages/db/prisma/migrations/` (all four
verified applying cleanly to local databases, including a fresh disposable
database on 2026-12-23):

- `20261214132207_app_schema` — consolidated application schema (accounts,
  verification, property/goods/service models, enquiries, saved searches/alerts,
  reviews, duplicates/appeals, audit/outbox, and auth tokens).
- `20261214132208_admin_sessions` — PostgreSQL triggers revoking refresh tokens
  when `ADMIN` role assignments change.
- `20261214132209_verification_location_snapshot` — location completeness check
  and immutability trigger on `user_verifications`.
- `20261214132211_admin_email_otp` — PostgreSQL triggers revoking admin sessions
  and invalidating login codes on admin email or account changes.

Run commands from the repository root:

```sh
pnpm db:setup         # apply checked-in migrations and seed master data
pnpm db:generate      # regenerate Prisma client
pnpm db:migrate       # create/apply a development migration
pnpm db:seed:master   # rerun the master data seed
pnpm db:seed:demo     # separately load/refresh synthetic demo data
pnpm db:seed:admin    # optional local-only admin account bootstrap
pnpm db:studio        # open Prisma Studio
```

`pnpm db:setup`, `pnpm db:seed`, `pnpm db:seed:master`, `pnpm db:seed:demo`
and `pnpm db:reset` are restricted to loopback database URLs. `pnpm db:seed`
runs the configured master seed through Prisma and does not load demo data.
`pnpm db:seed:admin` is also restricted to a loopback database and refuses
production mode. The admin seed script lives in
`packages/db/scripts/seed-admin.mjs` alongside the master and demo seed
scripts. It is separate from the repeatable master and demo seeds, requires
the admin seed variables in the root `.env`, and refuses to overwrite
an existing admin email. See
[Local development admin seed](./API.md#local-development-admin-seed) for the
required values and email delivery setup.

The admin authentication migration history was rewritten for development.
Recreate a disposable development database before applying these migrations;
rerunning the seed alone does not update an existing schema. Do not apply this
rewritten history to a database whose existing data must be retained.
The master seed lives in `packages/db/prisma/seed-master.sql` and is run by
`packages/db/scripts/seed-master.mjs`. It seeds the approved property types and
purposes, 39 active Pathankot localities and active home-service categories.
Rerunning the master seed restores the seeded records' names, relationships and
active status without changing their IDs or removing unrelated catalog rows.
`pnpm db:setup` and `pnpm db:reset` run only this master seed automatically;
neither command loads demo data. `pnpm db:reset` is destructive, requires
`CONFIRM_LOCAL_DB_RESET=1`, and also refuses non-loopback database URLs.

The demo seed lives in `packages/db/prisma/seed-demo.sql` and is run separately
by `packages/db/scripts/seed-demo.mjs` via `pnpm db:seed:demo`. It requires the
master seed to have run and fails with a clear error when required master data
is missing. It creates 24 synthetic, publicly visible listings and seller
profiles by default. Demo users use `example.test` email addresses. The
generated listing sellers have no login credentials; separate sign-in accounts
are described below. Demo listings have no photos because image bytes live in
private object storage; public galleries therefore use their normal empty state
until images are explicitly configured. Set `DEMO_LISTING_COUNT` to a whole
number from 1 to 500 before `pnpm db:seed:demo` to choose the number of demo
listings; sellers are generated as needed, with up to three listings each.
Re-running the demo seed updates its reserved demo records. Reducing the count
does not remove previously created records. Do not treat synthetic listings as
reviewed or production inventory. `pnpm db:push` synchronizes a schema without
creating a migration and should not replace checked-in migrations for shared
or production environments.

`PhoneVerificationRequest` (`phone_verification_requests`, included in
`20261214132207_app_schema`) tracks admin-assisted manual phone
verification submissions and immutable decision history (`PENDING`, `VERIFIED`,
`REJECTED`, `CANCELLED`) with `PhoneVerificationProvider` (`MANUAL`, `FIREBASE`,
`WHATSAPP`). Partial unique indexes
(`phone_verification_requests_one_pending_per_user_idx` and
`phone_verification_requests_one_pending_per_phone_idx`, both included in
`20261214132207_app_schema`) enforce at most one active `PENDING` request per
user and per normalized phone number. `User` stores
`phone_number_normalized`, `phone_verification_status` (`NOT_SUBMITTED`,
`PENDING`, `VERIFIED`, `REJECTED`), `phone_verification_provider`,
`phone_verified_by_id`, and `phone_verification_updated_at`; changing a mobile
number clears `phone`, `phone_verified_at`, and `phone_verified_by_id` in the
same transaction.

## Local demo accounts

After a successful `pnpm db:seed:demo`, use the regular web sign-in page with
one of these synthetic accounts:

| Email                                   | Scenario                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `demo-owner@example.test`               | Owner with verified email, fictional phone and synthetic identity verification             |
| `demo-dealer@example.test`              | Dealer with verified email, fictional phone, synthetic identity and dealer-business checks |
| `demo-unverified-owner@example.test`    | Owner with verified email but no phone or identity verification                            |
| `demo-customer@example.test`            | Customer with verified email and no seller capability                                      |
| `demo-provider@example.test`            | Service provider with verified email, fictional phone and synthetic identity verification  |
| `demo-unverified-provider@example.test` | Service provider with verified email but no phone or identity verification                 |

The command prints a randomly generated shared password **once**, after the
seed succeeds. Copy it from the terminal; no fixed password is stored in the
repository. Alternatively, set `DEMO_ACCOUNT_PASSWORD` in the command's
environment to a local-only password of 12–128 characters before running the
seed. Do not reuse a real password. The seed uses the API's installed Argon2id
dependency and stores only its hash in the database.

Every demo seed run resets these accounts' password and seeded
profile/verification fields, revokes their refresh tokens and invalidates their
existing sessions.
It preserves any additional non-admin capabilities and unrelated activity.
An identifier conflict or an admin role on a demo account stops the seed; do
not use these accounts in a shared or production database. Local commands
reject production mode and non-loopback hosts, but a loopback connection can
still point at a shared or forwarded database; verify the target first.

These are synthetic checks, not real approvals. The verified accounts use
fictional US 555 numbers for local testing, not deliverable contacts; never
call or message them. The verified provider receives 24 synthetic published
services across seeded categories/localities and all supported price types.
The demo owner and dealer share 30 initially published synthetic goods:
the original two plus four variants in each of the seven goods categories.
Vehicle years/mileage, brands, asking prices and daily/weekly/monthly rental
rates vary to exercise filters, four-column grids and pagination. All are in
Pathankot and use illustrative artwork, not real item photographs.
The original two synthetic goods enquiries remain for inbox testing.
Goods/enquiries do not enqueue emails and use stable reserved identifiers;
reseeding preserves seller edits, lifecycle/expiry and enquiry state rather
than republishing or renewing them. Conflicting goods ownership stops the seed.
Services retain their existing reserved-row upsert behavior. These inventory
counts are independent of `DEMO_LISTING_COUNT`, which controls properties only.
The public demo property listing sellers remain separate, cannot
sign in and have no verified phones, so contact reveal for those property
listings remains unavailable. Identity or dealer
business verification does not grant listing authority: new listings still
need separate authority approval, photos and moderation. The demo seed does not
create an admin login. A separate local-only admin seed is
available when explicitly configured; production admin access uses the
trusted-operator bootstrap described in the
[API documentation](./API.md#admin-authentication-and-permissions).

For integration validation, build the workspace and run
`pnpm --filter api test`. The API test runner automatically creates, migrates
and later drops a disposable loopback database derived from `DATABASE_URL`
(for example `property_portal_api_test`), or uses all ten explicitly configured
integration URLs. See the
[API testing notes](./API.md#testing-and-release-notes) for the
variable list and safeguards. The `demo-seed.integration.test.mjs` suite seeds the master and demo scripts,
modifies that disposable database, signs in with each scenario, and checks
password rotation, session invalidation, master-data restoration and a reduced
listing count.

On 2026-12-16 a freshly created disposable database
(`property_portal_mvp_validation`) accepted all four then-current migrations,
and the full API run passed **57 suites / 234 tests**, including all 23
integration suites with 0 skipped. Without the integration URLs the run passes
34 unit/HTTP suites (205 tests) and skips 23 suites. On 2026-12-23 a fresh
disposable database accepted all four migrations and the full API suite passed
**57 suites / 241 tests**, including concurrent duplicate-phone submission
coverage. These local validations do not replace running migrations and
verification against the target/staging environment.

Before deploying an application release that changes the schema, apply the
corresponding migration and regenerate/build the Prisma client as required by
the release procedure. Integration tests that modify data must use a
disposable database.
