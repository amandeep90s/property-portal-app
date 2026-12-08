<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

## Application development rules

Before changing a feature, check `docs/ARCHITECTURE.md` and the relevant
`docs/features/*.md` file for current behavior and requirements. Treat the
implementation and current-state documentation as authoritative; the PRD may
describe planned work that is not implemented yet. After implementing a
feature, update its relevant feature document; keep `docs/PRD.md` as a concise
scope index. Don't use any pnpm or npm commands to install or update
dependencies in this repository. After feature implementation, I will test the
feature in some other machine and if some issues are found I will update the
code and commit the changes.

### Web app

- Use [rozgar-local-app](https://github.com/amandeep90s/rozgar-local-app) as a
  reference for the web app's feature-oriented folder organization. Keep this
  repository's existing `apps/web/src` prefix: route entrypoints belong in
  `src/app`, domain-specific screens and behavior in `src/features`, and shared
  UI, hooks, localization, and utilities in their respective `src` directories.
  Adapt the reference structure to this repository; do not copy its files or
  move this app's existing directories.
- Keep `apps/web/src/app` route files thin; put feature screens and behavior in
  `apps/web/src/features`. Reuse the shared contracts and
  `@repo/api-client` for API calls rather than duplicating endpoint types or
  response-envelope handling.
- Keep the Web-to-API boundary on the server. Client Components call
  feature-owned Next.js server actions; Server Components call server-only
  feature methods. Both use the server-only client in
  `apps/web/src/lib/server-api-client.ts`, shared contracts and
  `@repo/api-client`. Do not call the API host with browser `fetch`, or import
  the server API client into client modules.
- Keep `API_BASE_URL` and `AUTH_PROXY_SECRET` server-only. Configure
  `API_BASE_URL` as the API origin; the integration adds `/api/v1`. Use the
  same cryptographically secure `AUTH_PROXY_SECRET` of at least 32 bytes in
  the web and API environments. The web signs the forwarded client IP and the
  API verifies it for rate limiting. Never return the secret, API cookies or
  tokens through client state or server-action results; return typed data and
  serializable errors, not raw `Response` objects. Validate server-action
  inputs with shared contracts.
- In production, the trusted ingress in front of Next.js must overwrite
  `X-Forwarded-For` with exactly one validated client IP and remove
  client-supplied forwarding headers. Pass required server variables through
  the web package's Turborepo task configuration; do not rename them to
  `NEXT_PUBLIC_*`.
- Keep each feature cohesive and isolated: feature-specific UI, state, and
  helpers belong in that feature; share code only when it is genuinely
  cross-feature, and avoid depending on another feature's internal files.
- Apply SOLID principles where they improve clarity and maintainability.
  Keep files and components focused on a clear responsibility; split code
  along meaningful boundaries rather than enforcing arbitrary line limits.
  Prefer straightforward, clearly named code and explicit types that junior
  developers can follow; avoid unnecessary abstractions.
- Use Tailwind CSS and the installed shadcn/ui components for styling and
  interface primitives. Use the existing default shadcn neutral theme
  (`base-nova`, Base UI) consistently across all pages. Reuse semantic theme
  tokens from `src/app/globals.css`, installed component variants and shared
  form controls; use Tailwind utilities for layout and responsiveness. Do not
  introduce brand-inspired styles, page-specific color palettes, decorative
  shadows or theme overrides unless explicitly requested. Preserve the
  existing light/dark tokens rather than forcing a separate theme per feature.
- Design every implemented page to feel professional, elegant and premium
  through clear hierarchy, deliberate spacing, readable typography, careful
  alignment, consistent component shapes, and complete responsive states.
  Review all implemented routes together so shared navigation, page shells,
  forms, cards and feedback states feel cohesive. Keep this visual polish
  within the existing neutral theme and semantic tokens; do not use decorative
  imagery, invented listing data, or unapproved brand palettes to create it.
- Keep authenticated UI reactive after sign-in and sign-out. When a mutation
  changes session state, update or invalidate the shared React Query session
  cache immediately so the header reflects the new state without a page
  refresh. Keep session data typed and limited to the existing session
  contract; credentials remain in HTTP-only cookies.
- Use React Hook Form for interactive forms and TanStack React Query for API
  data fetching and mutations. Keep server state in React Query rather than
  duplicating it in local component state.
- Use `nuqs` to read and update URL query state for search-related forms on
  public-facing pages, so filters and sorting are shareable and survive
  navigation or refresh.
- Prefer Server Components and server-side data loading where appropriate.
  Use Client Components for interaction that requires browser state or event
  handlers. UI visibility or client-side validation is not authorization;
  enforce permissions and business rules in the API.
- Use `next-intl` and the existing message files for all user-facing text;
  support the product's Punjabi, English and Hindi core journeys. Build
  accessible, mobile-first responsive UI with clear loading, success, empty
  and error states. Forms should validate input and prevent duplicate
  submissions while requests are pending.
- Add or update focused tests for changed user-visible behavior where a
  relevant test setup exists. Do not expose secrets through `NEXT_PUBLIC_*`
  variables or put sensitive data in client-side state or logs.
- Track every web UI feature in [docs/web-ui-plan.md](./docs/web-ui-plan.md).
  When a feature is completed, update that feature's status in the same change
  and record any relevant implementation note or dependency. Do not mark a
  feature complete until its user-visible acceptance criteria are met; mark
  work blocked when an API, migration, legal or operational gate prevents
  completion.
