# Web Design System

This is the visual source of truth for `apps/web`. Feature behavior and
acceptance criteria remain in the [feature requirements](./README.md#feature-requirements);
implementation status is tracked in the [web UI plan](./web-ui-plan.md).

## Design direction

Use the installed Darkmatter theme from tweakcn: clean neutral surfaces,
charcoal text, a restrained orange-brown primary, and muted blue-green
supporting colors. The result should feel trustworthy and premium for a local
property marketplace, with clear hierarchy and practical calls to action.
This is a property product, not a messaging product. Do not invent listing
activity, trust claims, or imagery when real application data is unavailable.

## Color and theme

The semantic light and dark tokens live in
[`apps/web/src/app/globals.css`](../apps/web/src/app/globals.css). Use them
through Tailwind utilities rather than page-specific hex values. Values below
are OKLCH and reflect the shared theme:

| Token                  | Light                           | Dark                            | Intended use                   |
| ---------------------- | ------------------------------- | ------------------------------- | ------------------------------ |
| `background`           | `oklch(1 0 0)`                  | `oklch(0.1797 0.0043 308.1928)` | Page canvas                    |
| `foreground`           | `oklch(0.2101 0.0318 264.6645)` | `oklch(0.8109 0 0)`             | Primary text                   |
| `card`                 | `oklch(1 0 0)`                  | `oklch(0.1822 0 0)`             | Content surfaces               |
| `card-foreground`      | `oklch(0.2101 0.0318 264.6645)` | `oklch(0.8109 0 0)`             | Text on cards                  |
| `popover`              | `oklch(1 0 0)`                  | `oklch(0.1797 0.0043 308.1928)` | Menus and popovers             |
| `popover-foreground`   | `oklch(0.2101 0.0318 264.6645)` | `oklch(0.8109 0 0)`             | Text in menus and popovers     |
| `primary`              | `oklch(0.6716 0.1368 48.5130)`  | `oklch(0.7214 0.1337 49.9802)`  | Main actions and emphasis      |
| `primary-foreground`   | `oklch(1 0 0)`                  | `oklch(0.1797 0.0043 308.1928)` | Text/icons on primary          |
| `secondary`            | `oklch(0.5360 0.0398 196.0280)` | `oklch(0.5940 0.0443 196.0233)` | Supporting actions/surfaces    |
| `secondary-foreground` | `oklch(1 0 0)`                  | `oklch(0.1797 0.0043 308.1928)` | Text/icons on secondary        |
| `muted`                | `oklch(0.9670 0.0029 264.5419)` | `oklch(0.2520 0 0)`             | Quiet grouped surfaces         |
| `muted-foreground`     | `oklch(0.5510 0.0234 264.3637)` | `oklch(0.6268 0 0)`             | Secondary text                 |
| `accent`               | `oklch(0.9491 0 0)`             | `oklch(0.3211 0 0)`             | Selected/interactive surfaces  |
| `accent-foreground`    | `oklch(0.2101 0.0318 264.6645)` | `oklch(0.8109 0 0)`             | Text/icons on accent surfaces  |
| `border` / `input`     | `oklch(0.9276 0.0058 264.5313)` | `oklch(0.2520 0 0)`             | Dividers and control outlines  |
| `ring`                 | `oklch(0.6716 0.1368 48.5130)`  | `oklch(0.7214 0.1337 49.9802)`  | Keyboard focus                 |
| `destructive`          | `oklch(0.6368 0.2078 25.3313)`  | `oklch(0.5940 0.0443 196.0233)` | Destructive actions and errors |

Use shadcn semantic names such as `bg-background`, `text-foreground`,
`bg-card`, `text-muted-foreground`, `border-border`, and `ring-ring`. Accent is
a surface token, not a text color on the page canvas; use `text-foreground` or
`text-muted-foreground` for readable labels and `text-accent-foreground` on
`bg-accent`. Never rely on color alone to convey a state.

## Typography

- Use Geist Mono for interface and display text. Use JetBrains Mono for
  tabular figures and technical values where a monospace face improves
  scanning.
- Both fonts are loaded through `next/font` in `apps/web/src/app/layout.tsx`.
  The shared `font-sans`, `font-heading`, and `font-mono` theme utilities map
  to the corresponding font variables in `globals.css`.
- Use one page `h1`, meaningful section `h2`s, concise body copy, and readable
  secondary/helper text. Prices and measurements should use existing
  locale-aware formatting.
- Avoid all-caps letter-spaced headings as a default; use small overlines
  sparingly and keep their foreground contrast accessible in both themes.

## Layout, spacing, and surfaces

- Design mobile-first. Public pages use the shared `max-w-7xl` content width.
  Protected account, seller and admin pages use the full available workspace
  width with `px-4 sm:px-6 lg:px-8` page gutters. Individual forms and text may
  retain narrower reading measures without constraining the page shell.
- The shared spacing unit is `0.25rem`; use the Tailwind spacing scale
  consistently. Give page titles and primary actions room, then group related
  fields and content with smaller, regular gaps.
- The shared radius is `0.75rem`. Use installed component radii and avoid
  oversized rounded panels.
- Use clear borders and restrained elevation only when they help distinguish
  working surfaces. Use cards for related information or actions, not to
  decorate continuous content. Avoid nested cards.
- Keep persistent navigation compact and legible. On mobile, allow controls to
  wrap without overlap or horizontal scrolling.

## Marketplace content and imagery

- Prioritize purpose, property type, locality, title, asking price, and only
  the specifications supplied by the API.
- Use the existing locale-aware price formatter. Missing price is “Price on
  request,” never zero.
- Use only listing, profile, and verification data returned by trusted
  contracts. Never invent listings, photos, statistics, availability,
  reviews, response activity, or verification badges.
- Search results whose contracts lack a photo remain text-first. On details,
  show only eligible listing photos returned by the public gallery API with a
  consistent crop; keep verification evidence private.
- Keep public locations coarse. Do not show exact private addresses,
  coordinates, or seller phone/contact links before the documented consented
  enquiry flow succeeds.
- Distinguish account capability from verification. Show a trust label only
  when the server returns the exact current status represented by it.

## Components and interaction

- Use Tailwind CSS v4, shadcn/ui `base-nova`, Base UI, and Lucide. Reuse
  shared primitives under `apps/web/src/components`; keep domain-specific
  composition and behavior in `apps/web/src/features`.
- Prefer semantic variants and tokens. Extend shared buttons, inputs, cards,
  dialogs, badges, and form controls only when the behavior is genuinely
  reusable; do not duplicate primitives.
- Use React Hook Form and shared Zod contracts for interactive forms. Identify
  required fields, show concise field errors, prevent duplicate submissions,
  and preserve values after recoverable errors.
- Every visible control needs a meaningful action, accessible name, visible
  keyboard focus, and appropriate pending, disabled, success, or failure
  feedback.
- Use React Query for server state where established. Keep Web-to-API calls on
  the server boundary described in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Responsive behavior and accessibility

- Check narrow mobile, tablet, laptop, and desktop sizes. Prevent horizontal
  overflow, clipped controls, and lost content; make touch controls comfortably
  targetable.
- Use semantic HTML, associated labels, keyboard-operable widgets, visible
  focus, sufficient contrast, and appropriate status text/announcements.
- Support reduced motion. Do not add animation unless it clarifies a state or
  interaction.
- Keep Punjabi, English, and Hindi user-facing copy in the existing
  `next-intl` messages. Let translated copy wrap without clipping.
- Data-driven screens must represent applicable loading, empty, error,
  validation, success, disabled, and permission-restricted states.

## Review and maintenance

Before feature work, read the relevant architecture and feature documents and
inspect existing routes, components, tokens, and font setup. For significant UI
work, review rendered pages at mobile, tablet, and desktop sizes when preview
tooling is available; verify keyboard use, responsive layout, localization,
and data states. Run relevant formatting, lint, type, test, and build checks
without installing or updating dependencies. Update this source of truth when
shared visual conventions change, and record rollout and acceptance in the
[web UI plan](./web-ui-plan.md).
