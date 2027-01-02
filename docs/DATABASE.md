# Database

The database is PostgreSQL with PostGIS. The Prisma schema at
[`packages/db/prisma/schema.prisma`](../packages/db/prisma/schema.prisma) is
the source of truth for models and generated types. Checked-in migrations in
`packages/db/prisma/migrations/` define deployed schema history; change schema
and migration together.

## Domain model

- **Accounts and access:** `User`, `UserRole`, `UserProfile`, admin grants and
  email-code challenges; refresh tokens and admin sessions; manual phone
  verification requests.
- **Seller trust:** `UserVerification`, `VerificationDocument` and
  `ListingAuthorization` keep identity, business and listing-specific authority
  separate.
- **Property catalog and listings:** `Locality`, `PropertyType`,
  `PropertyTypePurpose`, `Listing`, `PropertyDetails`, listing images,
  features, duplicate candidates/generations and seller appeals.
- **Goods:** `GoodsListing` is separate from property and service listings,
  with versioned category attributes, sale/rental offers, its own enquiries
  and ordered `GoodsImage` photo metadata.
- **Provider services:** `ServiceCategory`, `Service` and `ServiceEnquiry`.
- **Customer activity:** listing/service enquiries, saved listings, saved
  searches, viewing requests and reviews.
- **Operations/compliance:** privacy requests, reports, notifications, audit
  logs, outbox events and idempotency keys.
- **Header advertising:** `TickerCampaign` stores localized text, destination,
  new-tab preference, schedule, status, display order and creator. Public eligibility is derived
  from scheduled status and its start/end timestamps; no worker or payment
  record is required.
- **Commercial models:** plans, subscriptions, promotions, payments and
  refunds exist in the schema; customer-facing payment workflows are not
  implemented.

`ListingImage` and `GoodsImage` store object keys, ordering, cover status and
dimensions (property images also store perceptual hashes). Image bytes live in
private Cloudflare R2 storage, not PostgreSQL; verification-document bytes
remain in separate private object storage. Provider service-area locality UUIDs are validated from JSONB against
active localities by the API; public service-area filtering uses a partial
`jsonb_path_ops` GIN index alongside active-locality checks. Reviews use
`USER`, `LISTING` or `SERVICE` context, enforce one review per customer/target
and expose approved reviews only.

Public discovery indexes are partial SQL indexes in the `app_schema` migration
because Prisma does not model partial predicates, operator classes or descending
order. They cover public goods keyword search (`pg_trgm` GIN on title and
description), goods and listing default ordering, and service-area JSONB
containment; their predicates align with `PUBLISHED` and `deleted_at IS NULL`
public visibility.

## Ownership and lifecycle

- **Listings:** Seller drafts are private and soft-deleted. Publication and
  moderation use explicit lifecycle statuses including `UNDER_REVIEW`.
  Verification and listing-authority records stay separate. Publication sets
  the configured lifetime (60–90 days, default 90) and availability timestamp;
  expired, paused, deleted, unpublished and inactive-seller listings are
  excluded from public reads. Duplicate decisions preserve history and appeals;
  an overturned appeal returns to moderation.
- **Goods:** Private drafts, human moderation and 90-day expiry. Expiry,
  pause/close and sold/rented outcomes are audited; rejected or expired items
  can return to draft for resubmission. Advisory duplicate matches never change
  status or block publication.
- **Services:** Provider-owned drafts and services; publication requires
  active category/localities, current verified identity and scoped moderation.
  Service enquiries record consent, version and optional message; contact
  values come from the customer account and are visible only to the owning
  provider.
- **Saved searches:** Validated public-listing criteria are stored as JSONB
  with alert frequency defaulting to `OFF`, a digest-window checkpoint and
  last-notified timestamp. Alerts run only after the worker advances the
  checkpoint and delivers successfully.
- **Audit/outbox:** Sensitive actions are audited. Outbox events commit in the
  same transaction as the domain write and are dispatched by the
  [worker](./ARCHITECTURE.md#background-processing). Verification-document bytes
  live in private object storage; the database stores metadata and references.
- **Phone verification:** `PhoneVerificationRequest` stores
  `PENDING|VERIFIED|REJECTED|CANCELLED` history and provider
  (`MANUAL|FIREBASE|WHATSAPP`). Partial unique indexes allow only one pending
  request per user and per normalized phone. `User` stores normalized phone,
  status/provider and verifier fields; changing a number clears prior verified
  phone fields in the same transaction.

## Migrations and local database commands

Checked-in migrations:

- `20261214132207_app_schema` — consolidated application schema (accounts,
  verification, listings, goods, services, enquiries, saved searches/alerts,
  reviews, duplicates/appeals, audit/outbox, auth tokens and phone
  verification, free header ticker campaigns). Enables `postgis` and
  `pg_trgm` and includes partial public discovery indexes: goods
  title/description trigram GIN indexes, goods `(created_at DESC, id DESC)`,
  listings `(published_at DESC, id DESC)` and services service-area
  `jsonb_path_ops` GIN index.
- `20261214132208_admin_sessions` — triggers revoking refresh tokens when
  `ADMIN` role assignments change.
- `20261214132209_verification_location_snapshot` — location completeness and
  immutability for verification submissions.
- `20261214132211_admin_email_otp` — triggers revoking admin sessions and
  login codes when admin email/account changes.

Run from the repository root:

```sh
pnpm db:setup         # apply checked-in migrations + master seed
pnpm db:generate      # regenerate Prisma client
pnpm db:migrate       # create/apply a development migration
pnpm db:seed:master   # rerun master data only
pnpm db:seed:demo     # separately load/refresh synthetic demo data
pnpm db:seed:admin    # optional local-only admin bootstrap
pnpm db:reset         # destructive local reset + master seed
pnpm db:studio        # Prisma Studio
```

All local seed/setup commands accept loopback database URLs only and reject
production mode where applicable. `pnpm db:seed` is a Prisma seed alias for
master data only. The admin-auth migration history was rewritten during
development; recreate disposable development databases rather than applying it
over data that must be retained. Do not use `pnpm db:push` as a substitute for
checked-in migrations in shared or production environments.

### Master data

`packages/db/prisma/seed-master.sql`, run by
`packages/db/scripts/seed-master.mjs`, seeds approved property types/purposes,
39 active Pathankot localities and active home-service categories. Rerunning
restores seeded names, relationships and active status without changing IDs or
removing unrelated rows. `pnpm db:setup`, `pnpm db:reset` and `pnpm db:seed`
run only this seed. `pnpm db:reset` requires `CONFIRM_LOCAL_DB_RESET=1`.

### Demo data

`packages/db/prisma/seed-demo.sql`, run by
`packages/db/scripts/seed-demo.mjs`, requires master data and fails clearly if
it is missing. It creates by default:

- 24 synthetic published property listings and seller profiles using reserved
  `.test` emails (sellers have no login credentials or photos).
- Synthetic sign-in accounts documented below.
- 24 published services for the verified provider across seeded categories and
  localities.
- 30 published goods across all goods categories, split between the demo owner
  and dealer; categories, prices, rental periods and conditions vary.
- Two synthetic goods enquiries.

Set `DEMO_LISTING_COUNT` to a whole number from 1 to 500 before
`pnpm db:seed:demo` to change the number of demo properties; sellers are
generated as needed, up to three listings each. Property images are not created
because image bytes live in separate private storage. Goods use reserved
illustrative fixtures; their enquiry fixtures do not enqueue email notifications.

Rerunning updates generated demo records, restores seeded profile/verification
fields and rotates demo passwords. Reducing the count does not delete records
from earlier runs. Existing goods seller edits, lifecycle/enquiry state and
ownership conflicts are preserved/validated rather than overwritten. Service
records keep reserved-row upsert behavior. The demo seed does not create an
admin login.

## Local demo accounts

After `pnpm db:seed:demo`, sign in through the regular web login:

| Email                                   | Scenario                                                                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `demo-owner@example.test`               | Owner with verified email and manually verified synthetic Indian mobile, synthetic identity and published listing `demo-verified-owner-listing` for image-upload testing |
| `demo-dealer@example.test`              | Dealer with verified email and manually verified synthetic Indian mobile, synthetic identity and dealer-business checks                                                  |
| `demo-unverified-owner@example.test`    | Owner with a pending manual mobile-verification request and no identity verification                                                                                     |
| `demo-customer@example.test`            | Customer with verified email, no seller capability                                                                                                                       |
| `demo-provider@example.test`            | Service provider with verified email and manually verified synthetic Indian mobile and synthetic identity verification                                                   |
| `demo-unverified-provider@example.test` | Service provider with a rejected manual mobile-verification request and no identity verification                                                                         |

The command prints a randomly generated shared password once after success.
Alternatively set `DEMO_ACCOUNT_PASSWORD` to a local-only 12–128 character
password. Only the Argon2id hash is stored. Every demo run resets these
accounts' password/profile fields, revokes refresh tokens and invalidates
sessions; unrelated capabilities/activity are preserved. Never use demo
accounts, synthetic Indian mobile numbers or synthetic checks outside local testing.
The public demo property sellers cannot sign in and have no verified phones, so
listing-seller contact reveal remains unavailable for them. Identity/business
verification never bypasses the seller's per-listing declaration, image or
moderation requirements. The declaration does not verify ownership or legal
authority.

## Local development admin seed

`pnpm db:seed:admin` runs `packages/db/scripts/seed-admin.mjs`; it is restricted
to loopback databases and refuses production mode. Configure in root `.env`:

- Required: `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`,
  `ADMIN_SEED_GRANTOR_EMAIL`. The grantor must be a different existing active,
  email-verified account.
- Optional: `ADMIN_SEED_PERMISSION` (`USER_SUPPORT`, `LISTING_MODERATION`,
  `SELLER_VERIFICATION`, `PRIVACY_REVIEW`, `BILLING`, `CONFIGURATION`,
  `AUDIT_READ` or `ALL`, default `ALL`) and `ADMIN_SEED_SCOPE_TYPE`
  (`GLOBAL` default, or `CITY` with `ADMIN_SEED_COUNTRY_CODE`,
  `ADMIN_SEED_STATE_CODE`, `ADMIN_SEED_CITY_NAME`). `ALL` and `USER_SUPPORT`
  require global scope.

The script hashes the password and transactionally creates the user, `ADMIN`
role, scopes and audit record. It refuses to overwrite an existing account.
The grantor/operator email must be able to receive login codes through the
configured Resend email setup. For shared or production environments provision
admins offline with least-privilege scopes and audit records.

## Integration validation

Build the workspace and run `pnpm --filter api test`. The API test runner
creates, migrates and removes a disposable loopback database, then runs all
integration suites including demo-seed coverage. See
[API testing](./API.md#testing) for configuration. Never point integration
tests at shared or production data.
