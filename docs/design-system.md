# Web Design System

This document records the approved visual foundation and implementation
conventions for `apps/web`. Product behavior and acceptance criteria remain in
the [feature requirements](./README.md#feature-requirements); implementation
status is tracked in the [web UI plan](./web-ui-plan.md).

## Design direction

Create a calm, credible property marketplace that makes local discovery,
listing details and next steps easy to scan. Use clear hierarchy, useful
spacing, factual content and purposeful interactions to build trust. Do not
rely on decorative effects, fabricated activity or unsupported trust claims.

## Approved foundation

- Preserve the existing WhatsApp theme sourced from tweakcn. It is the
  approved color foundation, not a requirement for chat-style layouts or
  messaging patterns.
- The web app uses Tailwind CSS v4, shadcn/ui `base-nova`, Base UI components
  and Lucide icons. Reuse these installed primitives and their existing
  variants.
- Theme variables, semantic light/dark tokens and shadcn integration are
  defined in [`apps/web/src/app/globals.css`](../apps/web/src/app/globals.css);
  shadcn configuration is in [`apps/web/components.json`](../apps/web/components.json).
- Use semantic utilities such as `bg-background`, `text-foreground`,
  `bg-card`, `text-muted-foreground`, `border-border`, `bg-primary` and
  `focus-visible:ring-ring`. Avoid hardcoded colors when a semantic token fits.
- Without explicit developer approval, do not change global theme variables,
  fonts, radii or light/dark behavior to solve a single component problem. A
  theme redesign requires explicit approval.

## Type, spacing and surfaces

- The application uses Inter through `next/font`; retain the shared font setup
  and use a consistent Tailwind type scale for headings, body copy and labels.
- Use a clear page title, concise supporting text, and distinct section
  headings. Keep metadata and helper copy visually secondary but readable.
- Align primary page content to the existing `max-w-7xl` container with
  mobile-first horizontal padding (`px-4`, `sm:px-6`, `lg:px-8`) unless a
  feature has a documented reason to differ.
- Use the existing spacing scale and deliberate whitespace to group related
  information. Prefer simple borders and restrained elevation over nested
  surfaces or large decorative containers.
- The shared radius token is `0.625rem`. Prefer the installed component
  defaults and modest Tailwind radius utilities; avoid oversized rounded
  panels.
- Use cards to group related content or actions. Use plain section headings
  and dividers for continuous editorial content. Avoid placing cards inside
  cards without a clear interaction or hierarchy need.

## Marketplace content

- Prioritize purpose, property type, locality, title, asking price and supplied
  specifications in discovery results. Present prices using the existing
  locale-aware formatting; unknown prices must remain “Price on request,”
  never zero.
- Use only listing and profile data returned by trusted API contracts. Do not
  invent listings, photos, statistics, availability, reviews or verification
  badges. When a listing summary has no photo, prefer a clean text-first result
  rather than a fabricated image placeholder.
- Use listing photos only from eligible listing-image responses, with a
  consistent aspect ratio and appropriate crop. Keep verification evidence
  private.
- Keep public locations coarse. Never expose exact private addresses,
  coordinates, seller phone numbers or contact links before the documented
  consented enquiry flow succeeds.
- Distinguish account capabilities from verification. Show trust labels only
  when the server provides the exact current status represented by the label.

## Components and interaction

- Reuse shared controls in `apps/web/src/components` and existing
  feature-owned UI. Extend a shared component only when its behavior is
  genuinely reusable; do not create duplicate buttons, inputs, cards, dialogs
  or badges.
- Use React Hook Form and shared Zod contracts for interactive forms. Clearly
  identify required fields and preserve entered values when a recoverable
  error occurs.
- Every interactive control needs a real action, an accessible name and
  appropriate pending, disabled, success or failure feedback.
- Use React Query for API server state where established. Keep API calls on
  the server boundary and follow the architecture in
  [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Responsive, accessible and localized UI

- Design mobile-first and verify narrow mobile, tablet and desktop layouts.
  Prevent horizontal overflow, clipped labels and controls, and keep touch
  targets comfortable.
- Use semantic HTML, associated form labels, keyboard-operable controls,
  visible focus states and sufficient contrast. Do not communicate status by
  color alone; respect reduced-motion preferences.
- Put all user-facing copy in the existing `next-intl` messages. Preserve
  Punjabi, English and Hindi support for core journeys and allow translated
  text to wrap naturally.
- Data-driven pages must handle the applicable loading, empty, error,
  validation, success, disabled and permission-restricted states.

## Review and maintenance

For significant UI work, read the relevant architecture and feature documents,
inspect existing components and theme usage, and check the rendered page at
mobile and desktop sizes when preview tooling is available. Run relevant
formatting, lint, type, test and build checks without installing or updating
dependencies. Update this document only when the shared visual foundation or
conventions change; record feature-specific outcomes in the feature document
and [web UI plan](./web-ui-plan.md).
