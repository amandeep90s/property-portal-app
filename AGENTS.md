<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": true` in the root `turbo.json` or `turbo.jsonc` to opt in; this does not remove an existing block.

Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.

<!-- END:turborepo-agent-rules -->

## Application Development Rules

- Before changing a feature, check `docs/ARCHITECTURE.md` and the relevant `docs/features/*.md` file for current behavior and requirements.
- Treat the implementation and current-state documentation as authoritative; the PRD may describe planned work that is not implemented yet.
- After implementing a feature, update its relevant feature document; keep `docs/PRD.md` as a concise scope index.
- Do not use any pnpm or npm commands to install or update dependencies in this repository.
- After feature implementation, the developer will test the feature on another machine; still run the available local checks and report any limitations honestly.

## Web App Architecture

- Use `rozgar-local-app` as a reference for feature-oriented folder organization. Keep this repository's existing `apps/web/src` prefix: route entrypoints belong in `src/app`, domain-specific screens and behavior in `src/features`, and shared UI, hooks, localization, and utilities in their respective `src` directories.
- Keep `apps/web/src/app` route files thin; put feature screens and behavior in `apps/web/src/features`.
- Reuse shared contracts and `@repo/api-client` for API calls rather than duplicating endpoint types or response-envelope handling.
- Keep the Web-to-API boundary on the server. Client Components call feature-owned Next.js server actions; Server Components call server-only feature methods. Both use the server-only client in `apps/web/src/lib/server-api-client.ts`, shared contracts and `@repo/api-client`.
- Do not call the API host with browser `fetch`, or import the server API client into client modules.
- Keep `API_BASE_URL` and `AUTH_PROXY_SECRET` server-only. Configure `API_BASE_URL` as the API origin; the integration adds `/api/v1`.
- Use the same cryptographically secure `AUTH_PROXY_SECRET` of at least 32 bytes in the web and API environments. The web signs the forwarded client IP and the API verifies it for rate limiting.
- Never return the secret, API cookies, or tokens through client state or server-action results. Return typed data and serializable errors, not raw `Response` objects.
- Validate server-action inputs with shared contracts.
- In production, trusted ingress in front of Next.js must overwrite `X-Forwarded-For` with exactly one validated client IP and remove client-supplied forwarding headers.
- Pass required server variables through the web package's Turborepo task configuration; do not rename them to `NEXT_PUBLIC_*`.
- Keep each feature cohesive and isolated: feature-specific UI, state, and helpers belong in that feature. Share code only when it is genuinely cross-feature, and avoid depending on another feature's internal files.
- Apply SOLID principles where they improve clarity and maintainability. Keep files and components focused on a clear responsibility; split code along meaningful boundaries rather than enforcing arbitrary line limits. Prefer straightforward, clearly named code and explicit types; avoid unnecessary abstractions.

## UI/UX Design Rules

Use [`docs/design-system.md`](docs/design-system.md) as the shared reference
for the approved visual foundation and component conventions. Keep this file
as the operational checklist; do not duplicate the design-system document.

### Product and Design Intent

Build a polished, trustworthy, premium real-estate marketplace for property discovery and listing management, initially focused on Pathankot, Punjab, India, with room for future expansion.

The UI should communicate credibility, clarity, ease of use, and local relevance. Make property discovery and enquiry flows straightforward for buyers, renters, owners, and dealers. Follow the repository documentation for the actual product scope and roles; do not invent unsupported features.

### Visual foundation

- Follow [`docs/design-system.md`](docs/design-system.md) as the source of truth
  for the warm ivory and forest-green visual direction, semantic tokens, Geist Mono and JetBrains
  Mono typography, layout, and components.
- The approved palette is defined in `apps/web/src/app/globals.css` and
  supports light and dark modes. Use semantic tokens such as `background`,
  `foreground`, `primary`, `secondary`, `muted`, `accent`, `border`, `input`,
  and `ring`; avoid hardcoded colors when a token fits.
- Use Geist Mono for interface and display text and JetBrains Mono for tabular
  or technical values when useful. Keep both fonts loaded through the shared
  `next/font` setup and CSS font tokens.
- Build on Tailwind CSS v4 and the installed shadcn/ui `base-nova` / Base UI
  components. Reuse shared controls and variants; do not introduce a competing
  design system, chat-style patterns, or dependencies without approval.
- Global tokens express the shared visual identity. Use scoped styling for a
  one-off component treatment rather than changing the palette to fix it.
  Treat `accent` as a selected/interactive surface, not as text on the page
  canvas; use readable text tokens such as `muted-foreground` for overlines.

### Premium Visual Quality

Achieve premium quality through deliberate composition and usability, not by replacing the theme:

- Clear page and content hierarchy
- Balanced whitespace and consistent spacing
- Readable, intentional typography
- Strong alignment and grid structure
- Consistent component sizing and shapes
- Subtle, purposeful borders and elevation
- High-quality property imagery when provided by the app or approved assets
- Clear calls to action and uncluttered content
- Cohesive navigation, page shells, forms, cards, and feedback states

Avoid generic AI-generated designs, excessive gradients, glassmorphism, decorative shadows, unnecessary nested cards, oversized rounded containers, random colors, emoji icons, and ornamental elements without a UX purpose.

### Marketplace and Property UI

For documented marketplace features, prioritize:

- Search by location and locality
- Property purpose and category selection
- Useful filters and sorting
- Clear, scannable listing results
- Property photos with consistent aspect ratios and appropriate cropping
- Price, location, title, category, and key specifications
- Owner/dealer trust and verification status only when backed by real data
- Property details, galleries, amenities, and enquiry actions as supported
- Mobile-friendly search, filter drawers, and enquiry actions

Use Indian property terminology and currency formatting where appropriate, such as ₹25,00,000 or ₹12,000/month. Use only categories, attributes, and flows supported by project documentation and API contracts.

Never present fabricated listings, statistics, testimonials, verification status, or marketplace activity as real. If mock data is needed for a clearly isolated development preview, label it and keep it out of production behavior.

Respect documented enquiry/contact-gating requirements. Do not expose restricted contact details before the required server-side workflow has been completed.

### Forms and User Workflows

- Use the existing React Hook Form setup for interactive forms.
- Reuse shared validation schemas and Zod contracts.
- Clearly distinguish required and optional fields.
- Show field-level validation and concise, helpful error messages.
- Prevent duplicate submissions while requests are pending.
- Preserve entered values when recoverable validation or server errors occur.
- Provide clear success, loading, disabled, and failure states.
- Keep long property forms organized into understandable sections or steps where that improves usability.
- Follow documented owner, dealer, verification, listing moderation, and account workflows exactly.

### Components and shadcn/ui

- Use Tailwind CSS and installed shadcn/ui components with the existing `base-nova` / Base UI setup.
- Reuse semantic theme tokens from `apps/web/src/app/globals.css`, installed component variants, and shared form controls.
- Extend existing components when appropriate; avoid creating duplicate buttons, inputs, dialogs, badges, cards, or form patterns.
- Keep shared components genuinely reusable and domain-specific components inside their feature.
- Ensure every visible interactive control has a meaningful working action, appropriate feedback, and accessible labeling.
- Do not introduce new UI dependencies without a clear justification and developer approval.

### Responsive and Accessible UI

- Design mobile-first and verify mobile, tablet, laptop, and desktop layouts.
- Ensure property search, filters, listing cards, galleries, forms, dashboards, and admin tables work at narrow widths.
- Prevent horizontal overflow and clipped controls.
- Use semantic HTML, accessible labels, keyboard navigation, visible focus states, appropriate ARIA attributes, and sufficient contrast.
- Do not communicate important status using color alone.
- Respect reduced-motion preferences when using animation.
- Keep interactions touch-friendly on mobile.

### UI States and Data Integrity

Every data-driven screen or component must handle applicable:

- Loading and pending states
- Empty results and first-use states
- Validation errors
- API or network errors
- Success feedback
- Disabled states
- Missing optional fields
- Permission-restricted states

Prefer real API data and existing server-state patterns. Do not add permanent mock data or duplicate server state in local component state.

Verification badges, listing statuses, user roles, and admin actions must reflect trusted server data. UI visibility is not authorization; enforce permissions and business rules in the API.

## Frontend Data, State, and Localization

- Use TanStack React Query for API data fetching and mutations where already established. Keep server state in React Query rather than duplicating it in local state.
- Use `nuqs` to read and update URL query state for search-related forms on public-facing pages so filters and sorting are shareable and survive navigation or refresh.
- Prefer Server Components and server-side data loading where appropriate. Use Client Components only for interactions requiring browser state or event handlers.
- Keep authenticated UI reactive after sign-in and sign-out. When a mutation changes session state, update or invalidate the shared React Query session cache immediately so the header reflects the new state without a page refresh.
- Keep session data typed and limited to the existing session contract; credentials remain in HTTP-only cookies.
- Use `next-intl` and existing message files for all user-facing text.
- Support Punjabi, English, and Hindi core journeys through the existing localization approach. Do not hardcode user-facing strings in components when translation messages should be used.
- Do not expose secrets through `NEXT_PUBLIC_*` variables or put sensitive data in client-side state or logs.

## Visual Review and Completion

For each significant UI change:

1. Read the relevant architecture and feature documentation.
2. Inspect the existing page, theme, and reusable components.
3. Plan the layout and user interaction before implementing.
4. Implement within the existing feature and API architecture.
5. Review the rendered page when browser preview or screenshot tooling is available.
6. Check visual consistency with the approved palette and typography across
   implemented routes.
7. Verify responsive behavior, accessibility, and all relevant UI states.
8. Run applicable lint, type checks, tests, and build validation without installing or updating dependencies.
9. Fix discovered issues and report any checks that could not be run.

A UI feature is complete only when it meets documented acceptance criteria, uses the established theme consistently, works with the actual application data and flows, is responsive and accessible, and preserves existing architecture and functionality.

## Documentation and UI Plan

- Track every web UI feature in `docs/web-ui-plan.md`.
- When a feature is completed, update its status in the same change and record relevant implementation notes or dependencies.
- Do not mark a feature complete until its user-visible acceptance criteria are met.
- Mark work blocked when an API, migration, legal, or operational gate prevents completion.
- Add or update focused tests for changed user-visible behavior where a relevant test setup exists.

## Premium UI/UX and Design System Rules

All new and changed web UI must follow [`docs/design-system.md`](docs/design-system.md)
and maintain the premium, trustworthy, editorial property marketplace
direction described there.

- Reuse existing shared components before creating new ones. Keep shared
  colors, spacing, radii, typography and shadows consistent; use semantic
  tokens for shared visual values and justify scoped one-off treatments.
- Preserve mobile-first layouts, accessible labels, keyboard navigation,
  visible focus, sufficient contrast and reduced-motion preferences.
- Every data-driven page must include its applicable loading, empty, error,
  validation, success and permission-restricted states.
- Use real API data and existing business logic. Do not add fake listings,
  testimonials, reviews, activity or trust claims.
- Preserve authentication, authorization, role boundaries, contact gating,
  privacy, and Server Component / Client Component boundaries. Never expose
  sensitive dealer or owner verification information.
- Keep existing form validation conventions and typed contracts. Prevent
  duplicate submissions and provide recoverable, accessible feedback.
- Keep property imagery consistently cropped and responsive. Use only images
  supplied through approved assets or eligible API data; do not fabricate
  property photography.
- Test new or materially changed UI at mobile, tablet and desktop sizes when
  preview tooling is available. Use appropriately typed, maintainable
  components and avoid unnecessary dependencies or duplicate UI systems.

### Mandatory UI implementation checklist

Before completing a frontend task, confirm that:

1. The relevant architecture and feature documents were reviewed, and only
   existing or approved routes and behaviors are represented.
2. Existing shared components, theme tokens, localization messages and form
   patterns were reused where appropriate.
3. The page is responsive and has no horizontal overflow at mobile, tablet and
   desktop sizes.
4. Interactive controls are accessible by keyboard, have visible focus and
   meaningful labels, and honor reduced-motion preferences.
5. Applicable loading, empty, error, validation, success and disabled states
   are present and reflect real server data.
6. No fabricated listings, imagery, reviews, statistics, verification badges
   or unsupported trust claims were introduced.
7. Authentication, authorization, privacy and server-only API boundaries
   remain intact.
8. Relevant available checks were run without installing or updating
   dependencies, and their limitations are recorded.
9. The relevant feature documentation and `docs/web-ui-plan.md` status reflect
   the implementation and remaining acceptance work.
