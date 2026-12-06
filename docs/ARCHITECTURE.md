# Architecture

This document describes the current implementation. Product goals and planned
scope are in the [PRD](./PRD.md); the current database model and HTTP contract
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
The web app calls it through the typed API client. Shared Zod contracts in
`packages/contracts` define request and response shapes used by both the API and
client. `packages/db` owns the Prisma schema, generated client, migrations and
database helpers.

The worker dispatches committed `OutboxEvent` records into PostgreSQL-backed
pg-boss queues and invokes registered event handlers. Domain writes can append
outbox events using the same Prisma transaction, avoiding a split commit
between a database write and event creation. Delivery is at least once; event
handlers must be idempotent. Retries use backoff and eventually move jobs to a
dead-letter queue.

## API composition

`apps/api/src/app.module.ts` composes the authentication, admin, profile,
verification and listing modules with database infrastructure. The application
uses:

- The global `/api/v1` prefix.
- A success-envelope interceptor and a Problem Details exception filter.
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
Admin authentication is a separate MFA-backed session flow. Admin operations
check active grants and resource location scope in database queries or
mutations; the caller's grant-introspection endpoint is informational and is
not itself an authorization decision. Writes and sensitive reads use
transactional audit records where implemented.

Per-IP limits currently use process-local memory. Shared rate-limit storage
and trusted-proxy configuration are still required for multi-instance
deployment. See [Admin authentication and permissions](./API.md#admin-authentication-and-permissions)
for session and permission details.

## Background processing

The worker requires `DATABASE_URL`, polls pending outbox rows and dispatches
events to pg-boss. Add a handler in `apps/worker/src/handlers.ts` before
producing a new event type. A missing handler is treated as a failed event and
is retried; it is not silently discarded.

## Development topology

The local web app defaults to `http://localhost:3000`; the API defaults to
`http://localhost:3001`. PostgreSQL with PostGIS is required. The root README
documents local setup and validation commands.

The Swagger UI and OpenAPI JSON are exposed wherever the API runs. Restrict
access at the deployment boundary before exposing the service publicly.
Verification document workflows are disabled by default and limited to
synthetic development/test use.
