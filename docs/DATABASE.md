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
  scopes, invitations, MFA credentials and recovery-code records.
- **Seller trust:** `UserVerification`, `VerificationDocument` and
  `ListingAuthorization` represent identity/business verification and
  listing-specific authority evidence.
- **Catalog and listings:** `Locality`, `PropertyType`,
  `PropertyTypePurpose`, `Listing`, `PropertyDetails`, `ServiceCategory`,
  `Service`, listing images, features, duplicate-review candidates and seller
  appeals.
- **Customer activity:** listing and service enquiries, listing views, saved
  listings/searches, viewing requests and reviews.
- **Operations and compliance:** privacy requests, reports, notifications,
  audit logs, outbox events and idempotency keys.
- **Authentication support:** OTP requests, refresh tokens, admin login limits
  and authentication tokens.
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
listing status transitions. Verification and listing-authority review records
are separate so that identity verification is not conflated with permission
to advertise a particular property.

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
successful email delivery. Apply the saved-search-alerts migration before
deploying the updated API and worker.

Sensitive actions are audited. Outbox events are persisted in the same
transaction as the domain write that emits them, then dispatched by the
[worker](./ARCHITECTURE.md#background-processing). File bytes for the
synthetic verification-document foundation are held in private object storage;
the database stores document metadata and references, not the file content.

## Migrations and local database commands

Run commands from the repository root:

```sh
pnpm db:setup       # apply checked-in migrations and seed local data
pnpm db:generate    # regenerate Prisma client
pnpm db:migrate     # create/apply a development migration
pnpm db:seed        # rerun the development seed
pnpm db:studio      # open Prisma Studio
```

`pnpm db:setup` and `pnpm db:seed` are restricted to loopback database URLs.
The seed is development data, not a production catalog. It creates 24
synthetic, publicly visible listings and seller profiles by default. Set
`DEMO_LISTING_COUNT` to a whole number from 1 to 500 before `pnpm db:seed` to
choose the number of demo listings; sellers are generated as needed, with up
to three listings each. Re-running the seed updates its reserved demo records.
Reducing the count does not remove previously created records. Demo users use
`example.test` email addresses and have no login credentials. Demo listings
have no photos because image bytes live in private object storage; public
galleries therefore use their normal empty state until images are explicitly
configured. Do not treat synthetic listings as reviewed or production
inventory. `pnpm db:reset` is
destructive, requires `CONFIRM_LOCAL_DB_RESET=1`, and also refuses
non-loopback database URLs. `pnpm db:push` synchronizes a schema without
creating a migration and should not replace checked-in migrations for shared
or production environments.

Before deploying an application release that changes the schema, apply the
corresponding migration and regenerate/build the Prisma client as required by
the release procedure. Integration tests that modify data must use a
disposable database.
