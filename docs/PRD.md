# Grihzo — Product Requirements

- **Version:** 2.2
- **Status:** MVP scope approved; launch gates pending
- **Market:** Punjab, India. **Initial launch:** Pathankot only; wider Punjab
  coverage is future expansion, not a launch gate.
- **Product:** Property marketplace with separate local goods and
  property-services marketplaces.

## Vision

Help people across Punjab discover properties, goods and local services, and
contact providers through clearly scoped trust checks. Prioritize accurate
location coverage, freshness, privacy and useful enquiries over feature parity
with larger portals.

## Objectives

1. Build useful, fresh local property inventory.
2. Make mobile-first discovery straightforward.
3. Improve trust through separate seller checks, clear seller authority
   declarations and human moderation.
4. Generate measurable leads for owners and dealers.
5. Support local goods and services discovery alongside property search.
6. Add monetization only after local demand is validated.

## Experience principles

- Keep core journeys mobile-first, accessible and easy to scan. Show accurate
  data-backed trust labels, never unsupported claims.
- Keep discovery filters, sorting and pagination shareable through URL state.
- Localize MVP core journeys in Punjabi, English and Hindi.
- Keep contact details, exact addresses, coordinates and verification evidence
  private until the documented consented flow permits access.

## Release scope

### P0 — Initial pilot

Accounts and owner/dealer profiles; email and manual phone verification;
public browsing of dealer profiles;
identity and dealer-business review; per-listing owner/permission declaration;
property drafts,
photos, moderation and duplicate review; public property search/detail pages;
consented contact reveal and enquiry management; listing expiry and freshness;
Pathankot locality data; saved listings/searches and opt-in alerts; customer
viewing requests and reviews with moderation; the separate goods marketplace;
service-provider discovery and management; responsive, SEO-ready journeys; and
privacy/operational launch gates.

Inclusion in scope does not mean a feature is complete or cleared for launch.

Requirements:

- [Accounts and trust](./features/accounts-and-trust.md)
- [Listings and discovery](./features/listings-and-discovery.md)
- [Goods marketplace](./features/goods-marketplace.md)
- [Enquiries and privacy](./features/enquiries-and-privacy.md)
- [Services and growth](./features/services-and-growth.md)

### P1 — Follow-on

Customer safety/content reports and fully approved public FAQ, contact and team
pages remain follow-on where not already implemented in source. See
[Enquiries and privacy](./features/enquiries-and-privacy.md) and
[Public information pages](./features/public-information-pages.md).

### Post-pilot

Paid promotions, subscriptions, lead credits and payment/refund processing
require validated demand, founder approval and operational readiness. See
[Services and growth](./features/services-and-growth.md) and
[Payments and subscriptions](./features/payments-and-subscriptions.md).

Free, admin-assisted header ticker advertising is an approved initial-release
exception. It has no advertiser self-service or payment flow; see
[Header advertising](./features/advertising.md).

## Pilot measures

Directional 90-day goals, not automatic launch gates:

- 100 active listings.
- 20 active owner/dealer sellers with verified phone, current verified identity
  and at least one published listing (dealer-business verification not
  required).
- 50 valid enquiries, excluding spam or duplicates.

## Release gates

[List Launch readiness](./launch-readiness.md) is the source for decided scope,
legal/privacy/operational gates, blockers and deployment constraints. Use
synthetic data until the required approvals are recorded.

## Documentation ownership

Feature docs define product behavior. [API](./API.md),
[Architecture](./ARCHITECTURE.md) and [Database](./DATABASE.md) describe
current implementation. [Web UI plan](./web-ui-plan.md) tracks route status.
Scope changes require founder approval and recorded change control.
