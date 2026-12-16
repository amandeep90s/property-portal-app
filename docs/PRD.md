# PunjabAcres — Product Requirements

> Product overview and scope index. Detailed requirements are split by feature
> in [`docs/features/`](./features/); current implementation is documented in
> [Architecture](./ARCHITECTURE.md), [API](./API.md) and [Database](./DATABASE.md).

- **Version:** 2.1
- **Status:** MVP scope updated per product direction on 2026-12-14; launch gates pending
- **Founder approval:** 2026-12-02
- **Requirements review:** 2026-12-14
- **Product market:** Punjab, India. **Initial launch:** Pathankot only; wider
  Punjab location coverage remains a future expansion, not a launch gate.
- **Product:** Property marketplace with separate local goods and property-services marketplaces

## Product vision

Help people across Punjab discover properties, goods and local services, and
contact their providers with clearly scoped trust checks. Prioritize accurate
location coverage, freshness, privacy and useful enquiries over feature parity
with larger portals.

## Objectives

1. Build useful, fresh local property inventory.
2. Make mobile-first property discovery straightforward.
3. Improve trust through distinct seller checks, listing-authority review and
   human moderation.
4. Generate measurable leads for owners and dealers.
5. Support useful local goods and services discovery alongside the property
   marketplace.
6. Add monetization only after local demand is validated.

## User experience and visual direction

- Use the shared warm ivory and forest-green visual system, Geist Sans for
  interface typography and Geist Mono for tabular or technical values, and
  installed shadcn/ui components. See the
  [design system](./design-system.md) for implementation guidance.
- Keep core journeys mobile-first, accessible and easy to scan, with editorial
  hierarchy, reusable controls, clear property details, data-backed trust
  labels and next steps. Follow [the implemented design system](./design-system.md).
- Public discovery should make search filters and sorting clear and
  shareable. Search state should remain available in the URL when users refresh
  or share a result page.
- Localize the MVP core journeys in Punjabi, English and Hindi; user-facing
  copy must use the selected language consistently.

## Release scope

### P0 — Initial pilot

Accounts and owner/dealer profiles; email and seller phone verification;
identity, dealer-business and listing-authority review; property drafts,
photos, moderation and duplicate review; public property search/detail pages;
consented contact reveal and enquiry management; listing expiry and freshness;
Punjab city and locality data; the separate goods marketplace; service-provider
discovery and management; saved listings/searches and opt-in alerts; customer
viewing requests and reviews with moderation; responsive SEO-ready journeys;
privacy and operational launch gates. MVP core journeys will support Punjabi,
English and Hindi. Inclusion in scope does not mean a feature is complete or
cleared for public launch.

See the feature requirements for acceptance outcomes:

- [Accounts and trust](./features/accounts-and-trust.md)
- [Listings and discovery](./features/listings-and-discovery.md)
- [Goods marketplace](./features/goods-marketplace.md)
- [Enquiries and privacy](./features/enquiries-and-privacy.md)
- [Services and growth](./features/services-and-growth.md)

### MVP vertical — Goods marketplace

The separate [goods marketplace requirement](./features/goods-marketplace.md)
covers owner-listed vehicles, household goods and other items for sale or rent
as part of the current MVP scope.
Customers contact owners directly through a consented contact flow; the portal
does not process payments, bookings or transactions. This vertical is
separate from property listings and the service-provider directory. Its
implementation and release gates remain outstanding.

### P1 — Follow-on outside the current MVP

Customer safety/content reports and public about/FAQ/contact/team pages remain
follow-on scope. Details are in
[Enquiries and privacy](./features/enquiries-and-privacy.md),
[Public information pages](./features/public-information-pages.md) and the
relevant feature documents.

### Post-pilot

Paid promotions, subscriptions, lead credits, payment processing, advanced
recommendations and expansion beyond Punjab require validation and
founder approval. See [Services and growth](./features/services-and-growth.md)
and [Payments and subscriptions](./features/payments-and-subscriptions.md).

## Pilot measures

Working goals for the first 90 days after opening the pilot:

- 100 active listings.
- 20 active owner/dealer sellers with a verified phone, a current verified
  identity and at least one current published listing. Dealer-business
  verification is not required for this measure.
- 50 valid enquiries, excluding records identified as spam or duplicates.

These are directional goals, not automatic launch gates. Supporting measures
and definitions are in [Services and growth](./features/services-and-growth.md).

## Product decisions and release gates

The [Launch readiness](./launch-readiness.md) document is the single source for
decided scope, privacy/legal gates, pilot-versus-enterprise targets and release
readiness. The 2026-12-14 scope update expands on the founder-approved
2026-12-07 baseline; its formal change-control record remains outstanding. In
particular, real verification-document processing and
public launch with personal data require the specified legal/privacy approval.
Use synthetic data until approved.

## Documentation ownership

- Feature requirements define user and business behavior.
- [API](./API.md), [Architecture](./ARCHITECTURE.md) and
  [Database](./DATABASE.md) describe current implementation and contracts.
- Update the relevant feature document when product behavior changes; update
  current-state docs only when implementation or API/data contracts change.
- Record scope changes, rationale and approval through the established change
  control process.
