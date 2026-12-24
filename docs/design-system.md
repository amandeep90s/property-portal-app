# Web Design System

This is the implemented visual source of truth for `apps/web`. Feature
behavior and acceptance criteria remain in the [feature requirements](./README.md#product);
route rollout and validation status remain in the [web UI plan](./web-ui-plan.md).

## Design philosophy

Create a considered, editorial property marketplace for Punjab. Pathankot is
the current default search location and pilot-data focus, not the product's
geographic limit.
The interface should feel grounded and credible through readable content,
generous spacing, clear information hierarchy, restrained surfaces and useful
actions. It should not resemble a generic SaaS dashboard. The visual language
is a warm ivory canvas, forest-green actions, charcoal text and quiet
green-gray surfaces. Do not add unsupported product sections, fake activity,
imagery presented as authentic when it is not, or unsupported trust claims.

## Color tokens and themes

Semantic light and dark tokens are implemented in
[`apps/web/src/app/globals.css`](../apps/web/src/app/globals.css). Use Tailwind
semantic utilities. Do not hardcode shared palette colors in feature files.

| Token              | Light use                         | Dark use                       |
| ------------------ | --------------------------------- | ------------------------------ |
| `background`       | Soft neutral canvas               | Deep evergreen-charcoal canvas |
| `foreground`       | Charcoal-green text               | Warm near-white text           |
| `card` / `popover` | Clean white surfaces              | Raised evergreen surfaces      |
| `primary`          | Deep forest green actions         | Light botanical green actions  |
| `secondary`        | Quiet pale green surfaces         | Muted evergreen surfaces       |
| `muted`            | Cool neutral grouping             | Deep muted green grouping      |
| `muted-foreground` | Readable secondary text           | Soft sage secondary text       |
| `accent`           | Selected and interactive surfaces | Selected evergreen surfaces    |
| `border` / `input` | Neutral gray-green outlines       | Subtle green-gray outlines     |
| `ring`             | Forest-green keyboard focus       | Light green keyboard focus     |

Success, warning, destructive and informational states use semantic status
tokens and text or icons alongside color. Gold is a restrained data/detail
accent, not a second action color. `accent` is a surface; do not use it as body
text on the page canvas.

## Theme management

The root layout wraps the app in the shared `next-themes` provider with class
mode, system preference detection and persistence. Keep `defaultTheme="system"`
and `enableSystem`; the user's explicit light or dark choice is stored by
`next-themes`. The root `<html>` element suppresses only the class hydration
warning because the provider applies the saved/system class before paint. Keep
theme controls mounted in shared navigation and settings, and use semantic
tokens for menus, forms, dialogs, charts and empty/loading states so each
surface follows the active theme.

## Typography

- Use Geist Sans for interface and display text. Use Geist Mono only for
  tabular values or technical content where fixed-width alignment helps.
- Both fonts are loaded in `apps/web/src/app/layout.tsx` and mapped by the
  shared CSS font tokens. Headings use restrained negative tracking; body copy
  stays comfortable at regular weight and line height.
- Use one page `h1`, meaningful section `h2`s, concise body copy and readable
  helper text. Avoid all-caps tracking as a default.
- Use locale-aware formatting for prices, dates and measurements.

## Layout and surfaces

- Design mobile-first. Public pages use a `container` reading canvas; account,
  seller and admin workspaces use the available width with consistent gutters.
- All protected areas share `WorkspaceHeader` for the sticky sidebar-toggle,
  workspace label and role-specific controls. Use the same border, surface,
  minimum height and `px-4 sm:px-6 lg:px-8` gutters; keep authentication and
  grant-aware actions in their existing role-owned components.
- Use `WorkspacePageHeader` for protected page introductions: one `h1`, optional
  sentence-case eyebrow and description, a bottom divider, and optional
  non-interactive metadata. Do not put links or buttons beside page headings
  or add redundant browse/back rows above them. Place essential create/edit
  actions in their content panels or list/table toolbars; use the sidebar for
  workspace navigation. The top bar's workspace label is not a second page heading.
- Protected main content fills the width remaining beside the sidebar, with
  `w-full min-w-0` at shell boundaries and no public `container` or page-level
  maximum width. Profile and password panels also fill their content canvas.
  Keep readable line lengths for descriptions and bounded dialogs/error cards;
  tables should scroll within their own surfaces, not widen the page.
- Use the 0.25rem spacing scale. Let page titles and primary actions breathe;
  group related fields with smaller regular gaps.
- Seller property listing management uses a responsive two-column card grid
  from `md` upward; goods listings and seller lead inboxes use two columns from
  `lg` upward. Keep status, title, locality and price easy to scan, with
  lifecycle or response controls grouped below the details. Let appeal forms
  use the card's full inner width and keep lead contact information inside its
  authorized seller card.
- Seller property, goods and property-lead routes may use the shared
  `SellerSectionNav` for their related workflows. Keep it below the page header,
  show the active route with both text and state styling, allow links to wrap
  on mobile, and keep each navigation item keyboard-focusable.
- Shared component radius is 0.75rem. Prefer compact radii for dense controls
  and cards; reserve larger shapes for a specific usability purpose.
- Use thin borders and subtle elevation when they distinguish an interactive
  surface. Avoid nested cards, heavy shadows and decorative containers.
- Reserve decorative shapes for low-contrast framing around editorial content;
  do not use them to imply listing inventory, property photography or metrics.
- Keep persistent navigation compact. Let translated labels wrap on small
  screens without overlap or horizontal scrolling.
- The public header uses equal-width outer desktop grid tracks around its
  centered Home/Properties/Goods/Services navigation. Keep the brand on the
  left and theme/language/session controls on the right. Below `lg`, preserve
  the compact menus, including Home for visitors and signed-in users.

## Marketplace patterns

- Discovery emphasizes purpose, property type, locality, title, asking price
  and specifications supplied by the API.
- A missing asking price is “Price on request”, never zero. Show only optional
  fields that have values.
- Public property summaries and public goods/service responses currently
  contain no photo URLs. Property cards obtain eligible cover-first previews
  from the existing public gallery API only while near the viewport, sharing
  its cache and eligibility refresh policy. At the owner's request, cards and
  detail pages without photos use the shared `MarketplacePlaceholderImage` with local SVG
  artwork, semantic theme tokens, a visible localized illustration caption and
  accessible description. The homepage uses the same property/goods/service
  artwork. These are placeholders, not substitute photography or fake offers.
- Search results use a compact card hierarchy that prioritizes asking price,
  locality and contract-provided specifications. Keep secondary actions below
  the primary information and preserve the same card in saved-list views.
- Public property, goods and service result grids use one column by default, two at
  `md`, three at `lg` and four at `xl`. Allow category and offer labels to wrap
  within narrower cards; preserve real-data states, filters and pagination.
- Homepage, search and saved-property cards reuse `ListingCard` with a 16:11
  preview, compact icon specifications and a bottom-aligned price/basis.
  Keep optional Save/View/Remove controls outside its main link and retain
  contextual heading levels. Saved-property grids use up to three columns.
- Property detail galleries prefer eligible photos returned by the public
  gallery API. Detail galleries show the placeholder for a successful empty
  gallery or a failed individual image; keep the no-photo or failure message visible.
  Search previews also show labeled artwork while loading and on API errors,
  with distinct accessible loading/error feedback instead of claiming no photos.
  Loading and API failures retain their distinct states and retry controls.
  Never replace supplied, successfully loaded eligible photos with artwork.
- Keep public location data coarse. Never show private addresses, coordinates,
  verification evidence or seller contact details before the documented
  consented enquiry flow succeeds.
- Account capability is not verification. Trust labels must match trusted
  current server data.

## Components and interaction

- Use Tailwind CSS v4, installed shadcn/ui `base-nova` components, Base UI and
  Lucide. Reuse shared primitives in `apps/web/src/components`; keep
  marketplace composition inside its feature.
- Reuse button, input, card, dialog, badge, form and state patterns. Extend
  shared primitives only for behavior that is genuinely reusable.
- Interactive forms use React Hook Form and shared Zod contracts. Identify
  required fields, show concise field errors, prevent duplicate submits and
  preserve recoverable values.
- Use the shared Base UI Combobox for standalone choice fields and filters, and
  `FormCombobox` for React Hook Form fields. Localize option labels and the
  no-matches message; do not use native select controls in feature screens.
- Every control needs a meaningful action, accessible name, visible keyboard
  focus and pending, disabled, success or failure feedback as applicable.
- Dialogs and confirmation dialogs do not close on outside presses or Escape.
  Provide a keyboard-accessible close or cancel control; successful actions may
  still close them programmatically. Mobile navigation sheets remain separate.
- Confirm destructive deletion or removal before applying it, with clear
  pending and recoverable error states for server-backed operations.
- Use React Query for server state where already established. Preserve the
  server-only Web-to-API boundary in [Architecture](./ARCHITECTURE.md).

## Responsive behavior and accessibility

- Review mobile (320–767px), tablet (768–1023px), desktop (1024px+) and wide
  desktop (1440px+) layouts. Prevent horizontal overflow and clipped controls.
- Use semantic HTML, associated labels, keyboard-operable widgets, visible
  focus, adequate contrast and appropriate live announcements.
- Do not communicate important status by color alone. Respect
  `prefers-reduced-motion`; animation must clarify feedback or state.
- Keep Punjabi, English and Hindi user-facing copy in the existing `next-intl`
  messages. Allow translated text to wrap naturally.
- Data-driven screens represent applicable loading, empty, error, validation,
  success, disabled and permission-restricted states.

## Implementation and review

Before changing a feature, read its architecture and feature requirements and
inspect its existing routes, components, tokens and fonts. Keep route files
thin, feature code cohesive and current API/business behavior intact. For
significant UI changes, review rendered mobile, tablet and desktop pages when
preview tooling is available; verify keyboard use, localization, data states
and visual consistency. Run available formatting, lint, type, test and build
checks without installing or updating dependencies. Record route rollout and
acceptance in the [web UI plan](./web-ui-plan.md).
