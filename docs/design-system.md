# Web Design System

This is the implemented visual source of truth for `apps/web`. Feature
behavior and acceptance criteria remain in the [feature requirements](./README.md#feature-requirements);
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
fabricated property imagery or trust claims.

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
- Use the 0.25rem spacing scale. Let page titles and primary actions breathe;
  group related fields with smaller regular gaps.
- Shared component radius is 0.75rem. Prefer compact radii for dense controls
  and cards; reserve larger shapes for a specific usability purpose.
- Use thin borders and subtle elevation when they distinguish an interactive
  surface. Avoid nested cards, heavy shadows and decorative containers.
- Reserve decorative shapes for low-contrast framing around editorial content;
  do not use them to imply listing inventory, property photography or metrics.
- Keep persistent navigation compact. Let translated labels wrap on small
  screens without overlap or horizontal scrolling.

## Marketplace patterns

- Discovery emphasizes purpose, property type, locality, title, asking price
  and specifications supplied by the API.
- A missing asking price is “Price on request”, never zero. Show only optional
  fields that have values.
- Public result contracts currently contain no listing photos. Keep results
  text-first; never substitute stock, generated or fabricated imagery.
- Search results use a compact card hierarchy that prioritizes asking price,
  locality and contract-provided specifications. Keep secondary actions below
  the primary information and preserve the same card in saved-list views.
- Detail galleries use only eligible photos returned by the public gallery
  API, with consistent cropping and accessible controls.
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
