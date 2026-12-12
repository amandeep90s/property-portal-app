<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block.

Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.

<!-- END:turborepo-agent-rules -->

## Project rules

- Before changing a feature, read `docs/ARCHITECTURE.md` and its relevant
  `docs/features/*.md` file. Treat implementation and current-state docs as
  authoritative; keep `docs/PRD.md` as the scope index.
- For web UI, follow [`docs/design-system.md`](docs/design-system.md), reuse
  existing components and semantic tokens, keep routes thin under `src/app`,
  and put domain behavior under `src/features`. Track UI scope in
  `docs/web-ui-plan.md` and update relevant docs with feature changes.
- Use Geist Sans for interface typography and Geist Mono only for tabular or
  technical values. Keep light and dark themes defined by semantic CSS
  variables in `apps/web/src/app/globals.css`; theme preference is managed by
  the existing `next-themes` provider. Keep component, responsive and
  accessibility standards consolidated in `docs/design-system.md` rather than
  creating parallel design-system documents.
- Keep API access server-side: client components use feature-owned server
  actions; server components use server-only feature methods. Reuse shared
  contracts and `@repo/api-client`, validate action inputs, and return typed
  data/errors rather than raw responses. Never expose secrets, API cookies,
  tokens, private contact details or verification evidence to client state.
- Keep `API_BASE_URL` and `AUTH_PROXY_SECRET` server-only. The API origin gets
  `/api/v1` from the integration; use the same secure 32+ byte proxy secret in
  web and API environments. Pass server variables through Turbo config; never
  use `NEXT_PUBLIC_*`. Production ingress must replace forwarding headers with
  one validated client IP.
- Use existing React Query, nuqs, React Hook Form, Zod and next-intl patterns.
  Keep user-facing copy localized in Punjabi, English and Hindi. Preserve
  authorization, contact gating, accessible responsive behavior and real-data
  states. Never invent listings, imagery, activity or trust claims.
- Do not install or update dependencies with npm or pnpm. Run relevant
  available checks when implementing features and report limitations; do not
  mark UI work complete before its documented acceptance criteria are met.
