<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

## Application development rules

Before changing a feature, check `docs/ARCHITECTURE.md`, `docs/API.md` and
`docs/DATABASE.md` for current behavior and contracts. Treat the implementation
and these current-state docs as authoritative; the PRD may describe planned
work that is not implemented yet. Don't use any pnpm or npm commands to install
or update dependenices due to security concerns. After feature implementation,
I will test the feature in some other machine and if some issues are found I
will update the code and commit the changes. I will not use any package manager
commands to install or update dependencies in this repository.

### API

- Keep endpoints under `/api/v1` and preserve the success envelope,
  Problem Details error format, and documented HTTP status behavior.
- Define or update request and response schemas in `packages/contracts`, and
  export them from its `src/index.ts`. Use these schemas for API validation and
  response documentation, and in web requests; do not duplicate wire types.
- Follow the NestJS module boundaries: controllers handle HTTP concerns,
  services implement domain behavior, and repositories encapsulate persistence.
  Keep authorization and ownership checks on the server and scoped to the
  affected resource; never rely on web-side checks as access control.
- Validate all external input, document endpoints with the existing Swagger
  decorators, and preserve explicit error behavior. Use database transactions
  when a domain write and its audit or outbox record must succeed together.
  Outbox event handlers must be idempotent.
- Add or update focused API tests for changed behavior, including authorization
  and validation cases when relevant. Update `docs/API.md` when public behavior
  or contracts change.
- After implementing a new feature, update the relevant
  `docs/features/*.md` file with its business value and user-facing
  requirements/status. Keep `docs/PRD.md` as a concise scope index. Update
  `docs/ARCHITECTURE.md` with implemented domain behavior, endpoints and new
  database relationships; update `docs/API.md` and `docs/DATABASE.md` when
  their contracts or models change.

### Web app

- Keep `apps/web/src/app` route files thin; put feature screens and behavior in
  `apps/web/src/features`. Reuse the shared contracts and
  `@repo/api-client` for API calls rather than duplicating endpoint types or
  response-envelope handling.
- Prefer Server Components and server-side data loading where appropriate.
  Use Client Components for interaction that requires browser state or event
  handlers. UI visibility or client-side validation is not authorization;
  enforce permissions and business rules in the API.
- Use `next-intl` and the existing message files for user-facing text. Build
  accessible, responsive UI with clear loading, success, empty and error
  states; forms should validate input and prevent duplicate submissions while
  requests are pending.
- Add or update focused tests for changed user-visible behavior where a
  relevant test setup exists. Do not expose secrets through `NEXT_PUBLIC_*`
  variables or put sensitive data in client-side state or logs.
