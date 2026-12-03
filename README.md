# Property Portal

A pnpm and Turborepo monorepo with a Next.js web app, a NestJS API, and shared
Oxlint and Prettier configurations.

## Apps and packages

- `apps/web`: Next.js App Router frontend
- `apps/api`: NestJS HTTP API
- `packages/db`: shared Prisma schema and generated client
- `packages/oxlint-config`: shared Oxlint configurations
- `packages/prettier-config`: shared formatting rules for the web and API

## Requirements

- Node.js 24 or newer
- pnpm 11

## Development

Install dependencies and start both apps:

```sh
pnpm install
pnpm dev
```

The web app runs at [http://localhost:3000](http://localhost:3000), and the API
runs at [http://localhost:3001](http://localhost:3001).

Prisma dependencies and schema live in `packages/db`; the API consumes the
workspace package rather than installing Prisma directly. Use
`pnpm db:generate` to generate the client, `pnpm db:push` to sync a schema
without migrations, or `pnpm db:migrate` to create and run migrations.
`pnpm db:studio` opens Prisma Studio; `pnpm db:reset` resets the development
database. Set `DATABASE_URL` in the root `.env` file or process environment
before using database operations; the API can start without it until a database
operation is requested. The PostgreSQL server must have PostGIS installed; the
initial migration enables it before creating the geography column. The API's
Turbo `dev` task forwards `DATABASE_URL`. Request validation is set up with
Zod's `ZodValidationPipe`; attach it to route parameters such as
`@Body(new ZodValidationPipe(schema))`.

Run tasks across the workspace:

```sh
pnpm build
pnpm lint
pnpm check-types
pnpm --filter web format:check
pnpm --filter api format:check
```

Run an app task individually with a Turbo filter, for example
`pnpm exec turbo dev --filter=web`.
