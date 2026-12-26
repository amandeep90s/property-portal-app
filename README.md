# Grihzo

A pnpm/Turborepo monorepo for the Grihzo property marketplace, with a
Next.js web app, NestJS API, Prisma/PostgreSQL + PostGIS and a pg-boss worker.

## Workspace

- `apps/web`: Next.js frontend and server-side API integration
- `apps/api`: NestJS REST API under `/api/v1`
- `apps/worker`: outbox dispatcher, listing expiry and saved-search alerts
- `packages/api-client`: typed API client
- `packages/contracts`: shared Zod contracts
- `packages/db`: Prisma schema, migrations, generated client and seed scripts
- `packages/oxlint-config`, `packages/prettier-config`: shared tooling

## Requirements

- Node.js 24+
- pnpm 12.28.0 (declared in `packageManager`)
- PostgreSQL with PostGIS

## Local development

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Configure the local API environment (`apps/.env` or the root `.env` used by
   local tooling) or its process environment. Set `DATABASE_URL`, a 32+
   character `JWT_ACCESS_SECRET`, email settings for
   registration/password reset, and a matching 32+ byte `AUTH_PROXY_SECRET` for
   web and API.
3. Install, prepare the database and start the apps:

   ```sh
   pnpm install
   pnpm db:setup
   pnpm db:generate
   pnpm dev
   ```

Web runs at `http://localhost:3000`; API routes run at `http://localhost:3001`
with Swagger UI at `/api/v1/docs` and OpenAPI JSON at `/api/v1/docs-json`.
Restrict API documentation at the deployment boundary before public exposure.

### Database commands

Run from the repository root:

```sh
pnpm db:setup         # apply migrations and seed master data only
pnpm db:generate      # regenerate the Prisma client
pnpm db:migrate       # create/apply a development migration
pnpm db:seed:master   # rerun master data only
pnpm db:seed:demo     # load/refresh synthetic demo data
pnpm db:seed:admin    # optional local-only admin account bootstrap
pnpm db:reset         # destructive local reset + master seed (requires CONFIRM_LOCAL_DB_RESET=1)
pnpm db:studio        # Prisma Studio
```

Local database commands accept loopback URLs only and reject production mode
where applicable. `db:setup`, `db:seed:master` and `db:reset` never load demo
data. `db:seed:demo` requires master data and creates synthetic listings,
accounts, services and goods. See [Database](docs/DATABASE.md) for counts,
demo credentials and safety rules. `db:seed:admin` is separate from the
repeatable seeds and is documented in
[Local development admin seed](docs/DATABASE.md#local-development-admin-seed).

### Web/API integration

The web server calls the API through server-only feature methods or server
actions using `@repo/api-client` and `@repo/contracts`. Set `API_BASE_URL` to
the API origin; an existing `/api/v1` suffix is normalized. Do not expose API
origins, session cookies or secrets to browser state or `NEXT_PUBLIC_*`.

The web server signs the forwarded client IP using `AUTH_PROXY_SECRET`; the API
validates it before applying IP rate limits. In production, overwrite
`X-Forwarded-For` at the ingress with one validated client IP and remove
client-supplied forwarding headers. Root `.env` values act as a fallback for
the web app; `apps/web/.env.local` and existing process variables take
precedence. The root file does not expand `$VARIABLE` references.

The worker polls committed outbox records into PostgreSQL-backed pg-boss jobs.
Add handlers in `apps/worker/src/handlers.ts` before producing new event types;
handlers must be idempotent because delivery is at least once.

Verification-document workflows and contact-form delivery are disabled by
default and restricted to approved environments. Use synthetic data until the
legal/privacy gates in [Launch readiness](docs/launch-readiness.md) are met.

## Commit hooks and imports

The root `prepare` script enables Husky after dependencies are installed.
Run `pnpm lint:staged` to check staged files manually. Run `pnpm sort:imports`
from the repository root to sort imports across all apps. The pre-commit hook runs
Oxlint fixes for staged app files, then formats supported staged files with
Prettier. lint-staged preserves unstaged changes.

The shared Oxlint configuration sorts imports with side-effect imports
preserved first, followed by Node built-ins, npm packages, workspace packages
and `@/` aliases, then relative imports. Update
`packages/oxlint-config/base.ts` to change the grouping for all apps.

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

Build the workspace before running API tests because tests resolve API imports
from `dist`. The API test runner provisions and removes a disposable loopback
database when integration URLs are not supplied. See
[API testing](docs/API.md#testing) for details.

## Documentation

- [Documentation index](docs/README.md)
- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API](docs/API.md)
- [Database](docs/DATABASE.md)
- [Cloudflare R2 local setup](docs/development/cloudflare-r2-local-setup.md)
- [Web UI plan](docs/web-ui-plan.md)
- [Launch readiness](docs/launch-readiness.md)
- [Web design guidance](docs/design-system.md)
