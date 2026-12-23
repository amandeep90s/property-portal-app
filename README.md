# PunjabAcres

A pnpm and Turborepo monorepo for a property marketplace, with a Next.js web app,
a NestJS API, Prisma/PostgreSQL and shared Zod contracts for the PunjabAcres
property marketplace.

## Workspace

- `apps/web`: Next.js frontend
- `apps/api`: NestJS API
- `apps/worker`: pg-boss worker and transactional outbox dispatcher
- `packages/api-client`: typed fetch client for the shared success and error envelopes
- `packages/contracts`: shared request and response schemas
- `packages/db`: Prisma schema, migrations and generated client
- `packages/oxlint-config`, `packages/prettier-config`: shared tooling

## Requirements

- Node.js 24 or newer
- pnpm 12.23.0 (as specified in `package.json`)
- PostgreSQL with PostGIS

## Local development

1. Copy `.env.example` to `.env` at the repository root and configure the
   database. Prisma, the worker and the web app read this file.
2. Configure the API in `apps/.env` or its process environment. The API reads
   `apps/.env`; the root `.env` is not automatically loaded by the API. Set
   `DATABASE_URL`, a `JWT_ACCESS_SECRET` of at least 32 characters, and the
   email settings needed for registration and password reset. See `.env.example`
   for the available settings.
3. Install dependencies, apply migrations and the master seed, generate the
   Prisma client and start the apps:

   ```sh
   pnpm install
   pnpm db:setup
   pnpm db:generate
   pnpm dev
   ```

`pnpm db:setup` applies checked-in migrations and runs only the master seed
(property types and purposes, home-service categories and 39 Pathankot
localities). The master seed lives in `packages/db/prisma/seed-master.sql` and
can be rerun safely with `pnpm db:seed:master`; `pnpm db:seed` runs the same
master seed through Prisma. Local database commands accept only loopback
database URLs. Replace the development catalog with an approved local catalog
before public launch.

Demo data is loaded separately with `pnpm db:seed:demo`, which requires the
master seed to be present. It creates 24 synthetic published listings and
seller profiles by default using reserved `.test` email addresses, plus local
sign-in accounts, 24 provider services and 30 goods. Set `DEMO_LISTING_COUNT` to
a whole number from 1 to 500 before `pnpm db:seed:demo` to change the number of
demo listings. Rerunning the demo seed updates the generated demo records;
reducing the count does not delete records created by an earlier run. Demo
listing photos are not created because image files are stored separately in
private object storage. The demo seed prints a freshly generated shared account
password once after a successful run. See
[local demo accounts](docs/DATABASE.md#local-demo-accounts) for the account
names, verification states, and how to supply your own password.
`pnpm db:reset` is destructive, requires `CONFIRM_LOCAL_DB_RESET=1`, refuses
non-loopback database URLs, and after resetting runs only the master seed, not
the demo seed. Run `pnpm db:seed:demo` afterward if demo data is wanted.

The worker starts with `pnpm dev` and polls pending outbox records into the
PostgreSQL-backed pg-boss queue. Register event handlers in
`apps/worker/src/handlers.ts` before producing those event types; handlers must be
idempotent because delivery is at least once. Failed jobs retry with backoff
and are retained in the `outbox-events-dead-letter` queue after the retry
limit. `appendOutboxEvent` from `@repo/db` accepts a Prisma transaction client
so domain writes and their outbox record can commit atomically.

The web app runs at [http://localhost:3000](http://localhost:3000) and the API
at [http://localhost:3001](http://localhost:3001), with routes under `/api/v1`.
The web server calls the API through its server-side integration layer. Set
`API_BASE_URL` in the root `.env` or `apps/web/.env.local` to the API origin; the local default is
`http://127.0.0.1:3001` (see `apps/web/.env.example`). An existing versioned
base ending in `/api/v1` is also accepted and normalized. This value is never
sent to the browser. Set `AUTH_PROXY_SECRET` in the root `.env` (or
`apps/web/.env.local`) and
`apps/.env` to the same cryptographically secure value of at least 32 bytes.
Existing process environment variables and the web app's own Next.js env files
take precedence over the root `.env`. Restart the web server after changing it.
The root file uses Node.js dotenv parsing and does not expand `$VARIABLE`
references. Turborepo does not currently track this file as a web build input;
after changing build-time values, run `pnpm --filter web build` directly
instead of relying on a cached root build.
The web server signs the forwarded client IP and the API validates it before
using it for IP-based rate limits.
In production, configure the ingress in front of Next.js to overwrite
`X-Forwarded-For` with exactly one validated client IP and remove
client-supplied forwarding headers.
Interactive API documentation is available at
`http://localhost:3001/api/v1/docs`; the OpenAPI JSON is at
`http://localhost:3001/api/v1/docs-json`.
The UI and specification are currently exposed wherever the API runs; restrict
access at the deployment boundary before exposing the service publicly.
The web server forwards HttpOnly session cookies to the API. Verification
document routes are disabled by default and accept synthetic development/test
data only.
Prisma commands include `pnpm db:push` for schema synchronization without a
migration and `pnpm db:studio` for Prisma Studio.

## Validation

```sh
pnpm build
pnpm lint
pnpm check-types
pnpm --filter web format:check
node --test apps/web/test/load-root-env.test.mjs
pnpm --filter api format:check
pnpm --filter api test
pnpm --filter @repo/api-client test
pnpm --filter @repo/db test
```

Build the workspace before running API tests; they resolve API imports against
`dist`. API source uses the `@/` alias, which the Nest CLI resolves during build
and watch mode.

## API and project status

The API contains authentication, profile and capability endpoints, admin
grant introspection, authenticated verification history, and an admin
verification queue with start-review and rejection actions. An initial admin
dashboard reports permission-scoped verification queue and listing status
counts; see [Dashboard and user support](docs/API.md#dashboard-and-user-support).
Shared contracts live in `packages/contracts`. Authentication uses per-IP,
per-process in-memory rate limits; trusted proxy configuration and shared
rate-limit storage are still needed for deployment.

Admin email-code authentication and offline bootstrap are a development foundation,
not a release-ready admin system. See [Admin authentication and permissions](docs/API.md#admin-authentication-and-permissions)
for provisioning, security requirements and outstanding validation.
Verification approval remains disabled; real document collection is not yet
available. See [Verification review](docs/API.md#verification-review) for
scope, safeguards and outstanding validation.
The current MVP provides admin-assisted manual phone verification, documented in
[Phone verification](docs/API.md#phone-verification); Firebase and WhatsApp OTP
providers are deferred and no Meta configuration is required.
The [verification document foundation](docs/API.md#verification-documents) is
disabled by default and restricted to synthetic development/test data.
The [listing draft API](docs/API.md#listing-catalogs-and-drafts) supports private seller drafts
and property details, as well as active catalog reads. Submission, moderation
and public reads are documented in
[listing publication](docs/API.md#listing-submission-moderation-and-discovery).
The [admin catalog API](docs/API.md#admin-catalog) manages property types and
localities with scoped configuration grants.

## Documentation

- [Product documentation index](docs/README.md)
- [Product requirements overview](docs/PRD.md)
- [Current architecture](docs/ARCHITECTURE.md)
- [Database model and migrations](docs/DATABASE.md)
- [API reference and conventions](docs/API.md)
