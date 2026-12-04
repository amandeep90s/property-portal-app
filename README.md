# Property Portal

A pnpm and Turborepo monorepo for a property marketplace, with a Next.js web app,
a NestJS API, Prisma/PostgreSQL and shared Zod contracts.

## Workspace

- `apps/web`: Next.js frontend
- `apps/api`: NestJS API
- `packages/contracts`: shared request and response schemas
- `packages/db`: Prisma schema, migrations and generated client
- `packages/oxlint-config`, `packages/prettier-config`: shared tooling

## Requirements

- Node.js 24 or newer
- pnpm 12.23.0 (as specified in `package.json`)
- PostgreSQL with PostGIS

## Local development

1. Copy `.env.example` to `.env` at the repository root and configure the
   database. Prisma reads this file.
2. Configure the API in `apps/.env` or its process environment. The API reads
   `apps/.env`; the root `.env` is not automatically loaded by the API. Set
   `DATABASE_URL`, a `JWT_ACCESS_SECRET` of at least 32 characters, and the
   email settings needed for registration and password reset. See `.env.example`
   for the available settings.
3. Install dependencies, apply the database migrations, generate the Prisma
   client and start the apps:

   ```sh
   pnpm install
   pnpm db:migrate
   pnpm db:generate
   pnpm dev
   ```

The web app runs at [http://localhost:3000](http://localhost:3000) and the API
at [http://localhost:3001](http://localhost:3001), with routes under `/api/v1`.
The lockfile needs to be refreshed for recent workspace and API dependencies
before a frozen-lockfile install will work.

Prisma commands include `pnpm db:push` for schema synchronization without a
migration and `pnpm db:studio` for Prisma Studio. `pnpm db:reset` destroys
development database data.

## Validation

```sh
pnpm build
pnpm lint
pnpm check-types
pnpm --filter web format:check
pnpm --filter api format:check
pnpm --filter api test
```

Build the workspace before running API tests; they resolve API imports against
`dist`. API source uses the `@/` alias, which the Nest CLI resolves during build
and watch mode.

## API and project status

The API contains authentication, profile and capability endpoints, plus
authenticated, paginated verification history without document data.
Shared contracts live in `packages/contracts`. Authentication uses per-IP,
per-process in-memory rate limits; trusted proxy configuration and shared
rate-limit storage are still needed for deployment.

Admin TOTP authentication and offline bootstrap are a development foundation,
not a release-ready admin system. See [Admin MFA setup](docs/admin-mfa-setup.md)
for provisioning, security requirements and outstanding validation.
Scoped authorization, admin review routes and real document collection are
not yet available.

Implementation progress, pending work and launch gates are tracked in the
[PRD development flow](docs/property_marketplace_prd.md#26-application-development-flow-and-completion-tracker).
